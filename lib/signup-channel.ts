/**
 * "Create my channel instantly" on the sign-up form: a channel on our own Telegram account with the company bot
 * as admin, so broadcasts can be posted there. It is connected to the partner when the sign-up finishes.
 *
 *   TELEGRAM_SIGNUP_CHANNEL_PUBLIC=1  also try a public @username. Telegram allows an account only about 10,
 *                                     shared with the CRM onboarding, so the default is a private invite link.
 */
import type { Types } from "mongoose";
import { getMe } from "@/bot/telegram";
import { botConfigured } from "@/bot/config";
import { dbConnect } from "@/lib/db";
import { titleCase, usernameCandidates } from "@/lib/ib-onboarding";
import { ChannelReservation } from "@/lib/models/ChannelReservation";
import { TelegramGroup } from "@/lib/models/TelegramGroup";
import { withTelegramAccount } from "@/lib/telegram/account";
import { attachChannel, type AttachPartner } from "@/lib/telegram/attach";
import { codeOf } from "@/lib/telegram/mtproto";
import type { ChannelGateway, ChannelRef, UserRef } from "@/lib/telegram/channel-gateway";

const publicWanted = () => (process.env.TELEGRAM_SIGNUP_CHANNEL_PUBLIC ?? "").trim() === "1";

/** A public username if we may and can, else null (the channel stays private). */
async function publicName(tg: ChannelGateway, channel: ChannelRef, name: string, email: string): Promise<string | null> {
  if (!publicWanted()) return null;
  try {
    const current = await tg.currentUsername(channel);
    if (current) return current;
    for (const candidate of usernameCandidates(name, email).slice(0, 8)) {
      if ((await tg.setUsername(channel, candidate)) === "ok") return candidate;
    }
  } catch (e) {
    // A nicety only: at the public channel limit, or told to wait, a private link works just as well.
    console.warn("[signup-channel] no public username:", codeOf(e));
  }
  return null;
}

export interface SignupChannel {
  link: string;
  title: string;
}

/** Makes (or finishes) the channel of this token. Throws with the Telegram reason. */
export async function createSignupChannel(input: { token: string; name: string; email: string }): Promise<SignupChannel> {
  if (!botConfigured()) throw new Error("BOT_TOKEN is not set");
  await dbConnect();
  await ChannelReservation.init();
  const done = await ChannelReservation.findOne({ token: input.token }).lean();
  if (done?.link) return { link: done.link, title: done.title };

  const bot = (await getMe()).username;
  return withTelegramAccount(done?.sessionId ?? null, async (tg, sessionId) => {
    // Read again: a second click may have waited for the first one.
    const job =
      (await ChannelReservation.findOne({ token: input.token })) ??
      (await ChannelReservation.create({ token: input.token, email: input.email, title: titleCase(input.name).slice(0, 128) }));
    if (job.link) return { link: job.link, title: job.title };

    if (!job.chatId && job.startedAt) {
      // An earlier try never heard back from Telegram: take that channel over.
      const used = new Set((await ChannelReservation.distinct("chatId", { chatId: { $ne: null } })) as string[]);
      const orphan = (await tg.findCreated(job.title, new Date(job.startedAt.getTime() - 60_000))).find((c) => !used.has(`-100${c.id}`));
      if (orphan) Object.assign(job, { chatId: `-100${orphan.id}`, accessHash: orphan.accessHash, sessionId });
    }
    if (!job.chatId) {
      Object.assign(job, { startedAt: new Date(), sessionId });
      await job.save();
      const made = await tg.createChannel(job.title, `${job.title} on Telegram`);
      Object.assign(job, { chatId: `-100${made.id}`, accessHash: made.accessHash });
      await job.save();
    }

    const channel = { id: job.chatId!.replace(/^-100/, ""), accessHash: job.accessHash! };
    await tg.addBot(channel, bot);
    const username = await publicName(tg, channel, job.title, job.email);
    job.username = username?.toLowerCase() ?? null;
    job.link = username ? `https://t.me/${username}` : await tg.exportInvite(channel);
    await job.save();
    return { link: job.link, title: job.title };
  });
}

export async function hasSignupChannel(token: string): Promise<boolean> {
  await dbConnect();
  return Boolean(await ChannelReservation.exists({ token }));
}

/** The finished, unclaimed channel of a sign-up, or null. */
export async function pendingSignupChannel(token: string): Promise<{ link: string } | null> {
  await dbConnect();
  const r = await ChannelReservation.findOne({ token, partnerId: null, link: { $ne: null } }).select("link").lean();
  return r?.link ? { link: r.link } : null;
}

/** Connects the channel to the partner who just signed up, as the landing-page channel. */
export async function claimSignupChannel(token: string, partner: AttachPartner & { _id: Types.ObjectId }): Promise<void> {
  const r = await ChannelReservation.findOneAndUpdate({ token, partnerId: null, link: { $ne: null } }, { $set: { partnerId: partner._id } }, { returnDocument: "after" }).lean();
  if (!r?.chatId) return;
  await TelegramGroup.init(); // one owner per chat: the unique index must exist
  const result = await attachChannel(partner, null, { chatId: r.chatId, chatType: "channel", title: r.title, username: r.username ?? null, via: "bot", verified: true });
  if (!result.ok) console.error("[signup-channel] not connected:", result.error);
}

// ---------------------------------------------------------------- the partner as admin (we stay the owner)

type Owner = { _id: Types.ObjectId; name: string; telegramLink: string; phoneCountryCode?: string; phoneNumber?: string };

/** The channel we made for this partner, while it is still on their page and they are not its admin. */
export async function ownerChannel(partner: Pick<Owner, "_id" | "telegramLink">): Promise<{ id: string; title: string; invite: string | null } | null> {
  await dbConnect();
  const r = await ChannelReservation.findOne({ partnerId: partner._id, link: partner.telegramLink, adminAt: null }).lean();
  return r?.chatId ? { id: String(r._id), title: r.title, invite: r.ownerInvite ?? null } : null;
}

export interface OwnerAdminResult {
  admin: boolean;
  invite: string | null;
  /** Subscribers to pick yourself from, when we could not tell which one is the partner. */
  members?: { id: string; name: string }[];
}

/**
 * Gives the partner their invite link and, with `check`, makes them admin once they are in: whoever joined with
 * that link, else the account of their phone number. Otherwise (another number, or they joined through the lead
 * link) they pick themselves from the subscribers and come back with `userId`.
 */
export async function makeOwnerAdmin(partner: Owner, check: boolean, userId?: string): Promise<OwnerAdminResult | null> {
  const open = await ownerChannel(partner);
  if (!open) return null;
  const sessionId = (await ChannelReservation.findById(open.id).select("sessionId").lean())?.sessionId ?? null;
  return withTelegramAccount(sessionId, async (tg) => {
    const job = (await ChannelReservation.findById(open.id))!;
    const channel = { id: job.chatId!.replace(/^-100/, ""), accessHash: job.accessHash! };
    const newInvite = async () => {
      job.ownerInvite = await tg.exportInvite(channel, { once: true });
      await job.save();
    };
    if (!job.ownerInvite) await newInvite();
    if (!check) return { admin: false, invite: job.ownerInvite! };

    let user: UserRef | null = null;
    if (userId) user = (await tg.listMembers(channel)).find((m) => m.id === userId) ?? null;
    else {
      const joiners = await tg.inviteJoiners(channel, job.ownerInvite!);
      for (const joiner of joiners) if (!user && (await tg.isMember(channel, joiner))) user = joiner;
      if (!user && partner.phoneNumber) {
        const found = await tg.findUserByPhone(`${partner.phoneCountryCode ?? ""}${partner.phoneNumber}`, partner.name).catch(() => null);
        if (found && (await tg.isMember(channel, found))) user = found;
      }
      // The one-person link is used up and they are gone again: give them another.
      if (!user && joiners.length) await newInvite();
    }
    if (!user) {
      const members = (await tg.listMembers(channel)).map((m) => ({ id: m.id, name: m.name || "Unnamed account" }));
      return { admin: false, invite: job.ownerInvite!, members };
    }
    await tg.promote(channel, user);
    job.adminAt = new Date();
    await job.save();
    return { admin: true, invite: null };
  });
}
