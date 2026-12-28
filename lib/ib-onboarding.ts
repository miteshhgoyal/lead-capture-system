/**
 * IB CRM lead onboarding: Telegram channel, FCL page, partner login, invitation.
 *
 * Every step is stored on the Onboarding row. Calling run() again only does what is not done yet,
 * which is what makes "retry" and "marked Converted a second time" safe.
 */
import { randomInt } from "node:crypto";
import { revalidatePath } from "next/cache";
import { isValidObjectId, Types } from "mongoose";
import { z } from "zod";
import { hashPasswordAsync } from "./admin-auth";
import { loadTeam } from "./admin-scope";
import { invalidateAdminTree } from "./admin-tree";
import { dbConnect } from "./db";
import { TelegramSession } from "./models/ChannelStats";
import { Onboarding, type InviteStatus, type IOnboarding } from "./models/Onboarding";
import { Partner } from "./models/Partner";
import { generatePartnerPage } from "./page-builder/generate";
import { allocateSlug, normalizeTelegram, parsePhone } from "./partner-bulk";
import { invalidatePartnerCache } from "./partner-auth";
import { channelUsername } from "./telegram/links";
import { explain, openChannelGateway, TelegramError, type ChannelGateway, type UserRef } from "./telegram/channel-gateway";
import { emailSchema } from "./validation/contact";

export const OnboardingSchema = z.object({
  /** The CRM's id for the lead. The same value always means the same channel, page and login. */
  externalRef: z.string().trim().min(1, "externalRef is required").max(120),
  name: z.string().trim().min(2, "The lead needs a name").max(100, "The lead's name is too long"),
  email: emailSchema,
  phone: z.string().trim().max(40).default(""),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Choose a colour"),
  channelMode: z.enum(["own", "ours"], { message: "Choose the Telegram channel" }),
  channelInput: z.string().trim().max(200).default(""),
  /** Wanted username for a channel we create. */
  preferredUsername: z.string().trim().max(64).default(""),
  /** A page the CRM has already linked to this lead. */
  partnerId: z.string().refine(isValidObjectId, "Invalid page id").nullish(),
  /** Lead owner first, then their leader: the first matching sub-admin gets the partner. */
  ownerEmails: z.array(z.string().trim().toLowerCase().max(200)).max(10).default([]),
});
type Input = z.infer<typeof OnboardingSchema>;

export interface OnboardingDto {
  externalRef: string;
  name: string;
  email: string;
  color: string;
  channelMode: "own" | "ours";
  channelInput: string;
  preferredUsername: string;
  channel: { status: string; error: string | null; link: string | null; title: string | null };
  page: { status: string; error: string | null; id: string | null; url: string | null; existed: boolean };
  invitation: { status: string; error: string | null; inviteLink: string | null; joinedName: string | null } | null;
  account: { loginUrl: string; loginId: string; defaultPassword: string | null; existed: boolean } | null;
  /** Ready to send to the lead. Null until there is a page to send. */
  message: string | null;
}

export type OnboardingResult = { ok: true; onboarding: OnboardingDto } | { ok: false; status: number; error: string };

const siteUrl = () => (process.env.NEXT_PUBLIC_SITE_URL || "https://freecourselink.com").replace(/\/+$/, "");
const loginUrl = () => `${siteUrl().replace(/^https?:\/\//, "")}/partner/login`;
const HONORIFIC = /^(mr|mrs|ms|miss|dr|prof|sir|shri|smt)\.?$/i;

export function defaultPassword(name: string): string {
  const words = name.trim().split(/\s+/);
  const first = (words.find((w) => !HONORIFIC.test(w)) ?? words[0]).replace(/[^\p{L}\p{M}\p{N}]/gu, "") || "Partner";
  return `${first.charAt(0).toUpperCase()}${first.slice(1)}@123`;
}

/** First letter of every word capital; the rest stays as typed ("IB", "McKay"). */
export const titleCase = (s: string) =>
  s.trim().replace(/\s+/g, " ").replace(/(^|[\s._(-])(\p{Ll})/gu, (_, before: string, letter: string) => before + letter.toUpperCase());

const usernameOf = (s: string) =>
  titleCase(s.normalize("NFKD").replace(/[\u0300-\u036f]/g, ""))
    .replace(/[^A-Za-z0-9_]+/g, "")
    .replace(/_{2,}/g, "_")
    .replace(/^[^A-Za-z]+/, "")
    .slice(0, 32)
    .replace(/_+$/, "");

const WORDS = ["Trading", "Trades", "Trader", "FX", "Forex", "Markets", "Signals", "Capital", "Official"];
/** How many random endings to try with 1 digit, then 2, then 3 and so on. */
const DIGIT_TRIES = [9, 6, 5, 4, 4, 4];

/**
 * Telegram usernames: 5-32 letters, digits and _, starting with a letter.
 * The preferred one (else the name) as it is, then with a trading word, and digits only as a last resort.
 */
export function usernameCandidates(name: string, email: string, preferred = ""): string[] {
  const asked = usernameOf(preferred.trim().replace(/^(?:https?:\/\/)?(?:t\.me\/|telegram\.me\/|@)/i, ""));
  const words = name.split(/\s+/).filter((w) => !HONORIFIC.test(w)).join(" ");
  const base = [asked, usernameOf(words), usernameOf(email.split("@")[0])].find((s) => s.length >= 2) ?? "Trader";
  const fit = (tail: string) => base.slice(0, 32 - tail.length).replace(/_+$/, "") + tail;
  const worded = WORDS.filter((w) => !base.toLowerCase().includes(w.toLowerCase())).map((w) => fit(`_${w}`));
  const numbered = DIGIT_TRIES.flatMap((tries, i) => {
    const low = i ? 10 ** i : 1;
    const picked = new Set<number>();
    while (picked.size < tries) picked.add(randomInt(low, 10 ** (i + 1)));
    return [...picked].map((n) => fit(String(n)));
  });
  return [...new Set([base, ...worded, ...numbered])].filter((u) => u.length >= 5);
}

/** A public username or an invite link from whatever was typed, or null. */
export function parseOwnChannel(input: string): { link: string; lookup: { username: string } | { inviteHash: string } } | null {
  const link = normalizeTelegram(input);
  if (!link) return null;
  const username = channelUsername(link);
  if (username) return { link, lookup: { username } };
  const hash = /(?:\/\+|\/joinchat\/)([\w-]+)/.exec(link)?.[1];
  return hash ? { link, lookup: { inviteHash: hash } } : null;
}

// ---------------------------------------------------------------- Telegram account

const SESSION_LEASE_MS = 90_000;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** The admin's connected account. TELEGRAM_CHANNEL_ACCOUNT (its username) picks one when there are several. */
async function pickSession(preferred: string | null) {
  const account = (process.env.TELEGRAM_CHANNEL_ACCOUNT ?? "").trim().replace(/^@/, "");
  const filter = preferred
    ? { _id: preferred }
    : { ownerAdminId: null, ...(account ? { username: new RegExp(`^${account.replace(/\W/g, "")}$`, "i") } : {}) };
  const session = await TelegramSession.findOne({ ...filter, status: "active" as const }).sort({ createdAt: 1 }).select("+sessionEnc").lean();
  if (!session) {
    throw new TelegramError(
      preferred
        ? "The Telegram account that created this channel is no longer signed in. Sign it in again in FCL."
        : "No Telegram account is connected. In FCL open Admin > Messages > Connections and sign one in."
    );
  }
  return session;
}

/** One Telegram job per account at a time, across all server instances. */
async function withTelegram<T>(job: IOnboardingDoc, work: (tg: ChannelGateway, sessionId: string) => Promise<T>): Promise<T> {
  const session = await pickSession(job.channel.sessionId);
  const free = () => ({ _id: session._id, $or: [{ onboardingLockUntil: null }, { onboardingLockUntil: { $lt: new Date() } }] });
  let locked = false;
  for (let i = 0; i < 40 && !locked; i++) {
    locked = Boolean((await TelegramSession.updateOne(free(), { $set: { onboardingLockUntil: new Date(Date.now() + SESSION_LEASE_MS) } })).modifiedCount);
    if (!locked) await sleep(500);
  }
  if (!locked) throw new TelegramError("The Telegram account is busy with another lead. Retry in a moment.");
  let tg: ChannelGateway | null = null;
  try {
    tg = await openChannelGateway(session.sessionEnc);
    return await work(tg, String(session._id));
  } finally {
    await tg?.close();
    await TelegramSession.updateOne({ _id: session._id }, { $set: { onboardingLockUntil: null } });
  }
}

// ---------------------------------------------------------------- steps

type IOnboardingDoc = NonNullable<Awaited<ReturnType<typeof findJob>>>;
const findJob = (externalRef: string) => Onboarding.findOne({ externalRef });

async function ownChannelStep(job: IOnboardingDoc): Promise<void> {
  const own = parseOwnChannel(job.channelInput);
  if (!own) throw new TelegramError("Enter the channel as @username or a t.me link.");
  const found = await withTelegram(job, (tg) => tg.inspect(own.lookup));
  if (!found.ok) throw new TelegramError(found.reason);
  Object.assign(job.channel, { link: own.link, title: found.title, status: "done", error: null });
}

async function newChannelStep(job: IOnboardingDoc): Promise<void> {
  const title = titleCase(job.name).slice(0, 128);
  await withTelegram(job, async (tg, sessionId) => {
    let candidates = usernameCandidates(job.name, job.email, job.preferredUsername);

    if (!job.channel.chatId && job.channel.startedAt) {
      // An earlier try asked Telegram for a channel and never heard back: take that one over.
      const used = new Set((await Onboarding.distinct("channel.chatId", { "channel.chatId": { $ne: null } })) as string[]);
      const orphan = (await tg.findCreated(title, new Date(job.channel.startedAt.getTime() - 60_000))).find((c) => !used.has(c.id));
      if (orphan) Object.assign(job.channel, { chatId: orphan.id, accessHash: orphan.accessHash, sessionId });
    }

    if (!job.channel.chatId) {
      // Find a free name first, so a full account or a taken name never leaves an empty channel behind.
      let first = -1;
      for (let i = 0; i < candidates.length && first < 0; i++) if ((await tg.checkUsername(candidates[i])) === "free") first = i;
      if (first < 0) throw new TelegramError("Every username we tried for this name is taken. Retry to try new ones.");
      candidates = candidates.slice(first);
      job.channel.startedAt = new Date();
      job.channel.sessionId = sessionId;
      await job.save();
      const made = await tg.createChannel(title, `${title} on Telegram`);
      Object.assign(job.channel, { chatId: made.id, accessHash: made.accessHash, title });
      await job.save();
    }

    const channel = { id: job.channel.chatId!, accessHash: job.channel.accessHash! };
    let username = await tg.currentUsername(channel);
    for (const candidate of candidates) {
      if (username) break;
      if ((await tg.setUsername(channel, candidate)) === "ok") username = candidate;
    }
    if (!username) throw new TelegramError("The channel was created but no username could be set. Retry to try new ones.");
    Object.assign(job.channel, { username, title, link: `https://t.me/${username}`, status: "done", error: null });
  });
}

async function revalidate(partnerId: unknown, slug: string): Promise<void> {
  await invalidatePartnerCache(partnerId, slug).catch(() => {});
  void invalidateAdminTree().catch(() => {});
  try {
    revalidatePath(`/${slug}`);
  } catch {
    /* outside the Next runtime (tests, scheduler) */
  }
}

/** The page and login this email already has, the CRM's linked page first. */
async function existingPartner(job: IOnboardingDoc, partnerId: string | null | undefined) {
  const find = (q: object) => Partner.findOne(q).select("+passwordHash").sort({ createdAt: 1 });
  return (
    (partnerId ? await find({ _id: partnerId }) : null) ??
    (job.partnerId ? await find({ _id: job.partnerId }) : null) ??
    (await find({ externalRef: job.externalRef })) ??
    (await find({ loginId: job.email })) ??
    (await find({ email: job.email, passwordHash: { $type: "string" } })) ??
    (await find({ email: job.email }))
  );
}

/** Creates the minimal page and its login, or takes over what this email already has without resetting it. */
async function pageStep(job: IOnboardingDoc, partnerId: string | null | undefined): Promise<void> {
  let partner = await existingPartner(job, partnerId);
  if (!partner) {
    const phone = parsePhone(job.phone);
    if (!phone.ok) throw new TelegramError(`The lead's phone number cannot be used: ${phone.error}. Fix it in the CRM, then retry.`);
    const team = (await loadTeam()).filter((m) => m.isActive);
    const owner = job.ownerEmails.map((e) => team.find((m) => m.email.toLowerCase() === e)).find(Boolean);
    const taken = new Set((await Partner.find({}).select("slug").lean<{ slug: string }[]>()).map((p) => p.slug.toLowerCase()));
    const passwordHash = await hashPasswordAsync(defaultPassword(job.name));
    for (let attempt = 0; !partner; attempt++) {
      try {
        partner = await Partner.create({
          externalRef: job.externalRef,
          name: job.name,
          slug: allocateSlug(job.name, job.email, taken),
          email: job.email,
          phoneCountryCode: phone.code,
          phoneNumber: phone.number,
          telegramLink: job.channel.status === "done" ? job.channel.link! : "",
          theme: { primaryColor: job.color },
          pageStyle: "minimal",
          isActive: true,
          loginId: job.email,
          passwordHash,
          mustChangePassword: true,
          createdBy: "ib-experts",
          createdByAdminId: owner ? new Types.ObjectId(owner.id) : null,
          ...generatePartnerPage({ theme: { primaryColor: job.color }, name: job.name }, { pro: true, archetype: "webinar" }),
        });
        job.accountCreated = true;
      } catch (e) {
        if ((e as { code?: number }).code !== 11000 || attempt >= 3) throw e;
        // Someone else took the address or created this account in the meantime.
        partner = await existingPartner(job, partnerId);
      }
    }
  } else if (!partner.passwordHash && !(await Partner.exists({ loginId: job.email, _id: { $ne: partner._id } }))) {
    // A page without any login yet: give it one.
    await Partner.updateOne(
      { _id: partner._id },
      { $set: { loginId: job.email, passwordHash: await hashPasswordAsync(defaultPassword(job.name)), mustChangePassword: true } },
      { runValidators: false }
    );
    job.accountCreated = true;
  }
  job.partnerId = partner._id;
  job.page.status = "done";
  job.page.error = null;
  await job.save();
  await revalidate(partner._id, partner.slug);
}

/** A page made before its channel existed gets the link now. A link already there is never replaced. */
async function linkChannelToPage(job: IOnboardingDoc): Promise<void> {
  if (!job.partnerId || job.channel.status !== "done") return;
  const partner = await Partner.findOneAndUpdate(
    { _id: job.partnerId, telegramLink: { $in: ["", null] } },
    { $set: { telegramLink: job.channel.link } }
  ).select("slug").lean();
  if (partner) await revalidate(partner._id, partner.slug);
}

async function inviteStep(job: IOnboardingDoc): Promise<void> {
  const channel = { id: job.channel.chatId!, accessHash: job.channel.accessHash! };
  await withTelegram(job, async (tg) => {
    if (!job.invite.link) {
      job.invite.link = await tg.exportInvite(channel);
      job.invite.reusable = true;
    }
    // Nothing is sent from our Telegram account: staff send the link themselves.
    job.invite.status = "manual";
    job.invite.error = null;
    await job.save();
    // Knowing who they are by phone lets them be made admin however they join.
    const phone = parsePhone(job.phone);
    const user = phone.ok ? await tg.findUserByPhone(`${phone.code}${phone.number}`, titleCase(job.name)).catch(() => null) : null;
    if (user) {
      job.invite.userId = user.id;
      job.invite.userAccessHash = user.accessHash;
    }
  });
}

const WAITING: InviteStatus[] = ["sent", "manual", "joined"];

/** Makes the lead an admin once they are in the channel. */
async function promoteStep(job: IOnboardingDoc): Promise<void> {
  if (!WAITING.includes(job.invite.status)) return;
  const channel = { id: job.channel.chatId!, accessHash: job.channel.accessHash! };
  job.invite.checkedAt = new Date();
  await withTelegram(job, async (tg) => {
    job.invite.error = null;
    let user: UserRef | null = job.invite.userId ? { id: job.invite.userId, accessHash: job.invite.userAccessHash! } : null;
    if (user && !(await tg.isMember(channel, user))) user = null;
    if (!user) {
      // Not found by phone (hidden, or they use another number): whoever joined with their link.
      const joiners = await tg.inviteJoiners(channel, job.invite.link!);
      if (joiners.length > 1) {
        job.invite.error = "Several people joined with the invite link, so none was made admin. Make the right one admin in Telegram.";
        return;
      }
      if (!joiners.length) {
        // Links made before were good for one person only: swap in one that does not run out.
        if (!job.invite.reusable) {
          job.invite.link = await tg.exportInvite(channel);
          job.invite.reusable = true;
        }
        return;
      }
      user = joiners[0];
      job.invite.userId = user.id;
      job.invite.userAccessHash = user.accessHash;
    }
    job.invite.status = "joined";
    job.invite.joinedName = user.name ?? job.invite.joinedName;
    await tg.promote(channel, user);
    job.invite.status = "admin";
    job.invite.error = null;
  });
}

// ---------------------------------------------------------------- entry points

const LOCK_MS = 2 * 60_000;

async function lock(externalRef: string): Promise<IOnboardingDoc | null> {
  return Onboarding.findOneAndUpdate(
    { externalRef, $or: [{ lockedUntil: null }, { lockedUntil: { $lt: new Date() } }] },
    { $set: { lockedUntil: new Date(Date.now() + LOCK_MS) } },
    { returnDocument: "after" }
  );
}
const unlock = (externalRef: string) => Onboarding.updateOne({ externalRef }, { $set: { lockedUntil: null } });

const message = (e: unknown): string => {
  if (e instanceof TelegramError) return e.message;
  console.error("[ib-onboarding]", e instanceof Error ? e.message : e);
  return explain(e);
};

/** Takes changed choices, but only for steps that have not happened yet. */
function applyInput(job: IOnboardingDoc, input: Input): void {
  if (job.page.status !== "done") {
    Object.assign(job, { name: input.name, email: input.email, color: input.color, ownerEmails: input.ownerEmails });
  }
  job.phone = input.phone || job.phone;
  if (job.channel.status !== "done") {
    if (job.channelMode !== input.channelMode) {
      job.channel.status = "pending";
      job.channel.error = null;
      job.channelMode = input.channelMode;
    }
    job.channelInput = input.channelInput;
    job.preferredUsername = input.preferredUsername;
  }
}

export async function runOnboarding(raw: unknown): Promise<OnboardingResult> {
  const parsed = OnboardingSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, status: 400, error: parsed.error.issues[0]?.message ?? "Invalid details" };
  const input = parsed.data;
  if (input.channelMode === "own" && !input.channelInput) return { ok: false, status: 400, error: "Enter the lead's channel username or link" };

  await dbConnect();
  if (!(await Onboarding.exists({ externalRef: input.externalRef }))) {
    await Onboarding.init(); // the unique index must exist before two calls can race
    try {
      await Onboarding.create({ ...input, partnerId: null });
    } catch (e) {
      if ((e as { code?: number }).code !== 11000) throw e;
    }
  }
  const job = await lock(input.externalRef);
  if (!job) return { ok: false, status: 409, error: "This lead is already being set up. Wait a moment, then check again." };

  try {
    applyInput(job, input);

    if (job.channel.status !== "done") {
      try {
        await (job.channelMode === "own" ? ownChannelStep(job) : newChannelStep(job));
      } catch (e) {
        job.channel.status = "failed";
        job.channel.error = message(e);
      }
      await job.save();
    }

    // Their own channel has to be right before there is a page. Ours can be added to the page later.
    if (job.page.status !== "done" && !(job.channelMode === "own" && job.channel.status !== "done")) {
      try {
        await pageStep(job, input.partnerId);
      } catch (e) {
        job.page.status = "failed";
        job.page.error = e instanceof TelegramError ? e.message : "The page could not be created. Please retry.";
        if (!(e instanceof TelegramError)) console.error("[ib-onboarding] page", e instanceof Error ? e.message : e);
      }
    }
    await linkChannelToPage(job);

    if (job.channelMode === "ours" && job.channel.status === "done") {
      try {
        if (job.invite.status === "pending" || job.invite.status === "failed") await inviteStep(job);
        await job.save();
        await promoteStep(job);
      } catch (e) {
        if (!WAITING.includes(job.invite.status)) job.invite.status = "failed";
        job.invite.error = message(e);
      }
    }
    await job.save();
    return { ok: true, onboarding: await toDto(job) };
  } finally {
    await unlock(input.externalRef);
  }
}

async function checkJoin(externalRef: string): Promise<void> {
  const job = await lock(externalRef);
  if (!job) return;
  try {
    if (job.channel.status === "done" && WAITING.includes(job.invite.status)) {
      try {
        await promoteStep(job);
      } catch (e) {
        job.invite.error = message(e);
      }
      await job.save();
    }
  } finally {
    await unlock(externalRef);
  }
}

export async function getOnboardingJob(externalRef: string, check = false): Promise<OnboardingDto | null> {
  await dbConnect();
  if (check) await checkJoin(externalRef);
  const job = await findJob(externalRef);
  return job ? toDto(job) : null;
}

/** Scheduler: makes admins of leads who joined since the last look. Stops asking after 30 days. */
export async function checkPendingInvites(limit = 10): Promise<number> {
  await dbConnect();
  const due = await Onboarding.find({
    "invite.status": { $in: WAITING },
    createdAt: { $gt: new Date(Date.now() - 30 * 86_400_000) },
    $or: [{ "invite.checkedAt": null }, { "invite.checkedAt": { $lt: new Date(Date.now() - 10 * 60_000) } }],
  }).sort({ "invite.checkedAt": 1 }).limit(limit).select("externalRef").lean();
  for (const job of due) await checkJoin(job.externalRef);
  return due.length;
}

function messageFor(d: OnboardingDto): string | null {
  if (!d.page.url || !d.account) return null;
  if (d.channelMode === "ours" && !d.channel.link) return null;
  const lines = [
    `Hi ${d.name}, your page is ready: ${d.page.url}`,
    `Partner login: ${d.account.loginUrl}`,
    `ID: ${d.account.loginId}`,
    `Password: ${d.account.defaultPassword ?? "the one you already use (unchanged)"}`,
  ];
  if (d.channelMode === "own") {
    lines.push("Please log in to the partner portal and complete the remaining onboarding steps.");
  } else {
    const invite = d.invitation!;
    if (invite.status === "admin") lines.push(`Channel: ${d.channel.link}`, "You are now an admin of your channel.");
    else if (invite.status === "joined") lines.push(`Channel: ${d.channel.link}`, "Thank you for joining. We will make you admin shortly.");
    // Only the invite link here: joining through it is how we know who to make admin.
    else if (invite.inviteLink) lines.push(`Please join your channel with this link so we can make you admin: ${invite.inviteLink}`);
    else lines.push(`Channel: ${d.channel.link}`);
  }
  return lines.join("\n");
}

async function toDto(job: IOnboarding | IOnboardingDoc): Promise<OnboardingDto> {
  const partner = job.partnerId
    ? await Partner.findById(job.partnerId).select("slug loginId mustChangePassword").lean()
    : null;
  const dto: OnboardingDto = {
    externalRef: job.externalRef,
    name: job.name,
    email: job.email,
    color: job.color,
    channelMode: job.channelMode,
    channelInput: job.channelInput,
    preferredUsername: job.preferredUsername ?? "",
    channel: { status: job.channel.status, error: job.channel.error, link: job.channel.link, title: job.channel.title },
    page: {
      status: partner ? job.page.status : job.page.status === "done" ? "failed" : job.page.status,
      error: !partner && job.page.status === "done" ? "This page was deleted on FCL." : job.page.error,
      id: partner ? String(partner._id) : null,
      url: partner ? `${siteUrl()}/${partner.slug}` : null,
      existed: Boolean(partner) && !job.accountCreated,
    },
    invitation:
      job.channelMode === "ours"
        ? { status: job.invite.status, error: job.invite.error, inviteLink: job.invite.link, joinedName: job.invite.joinedName }
        : null,
    account: partner?.loginId
      ? {
          loginUrl: loginUrl(),
          loginId: partner.loginId,
          // Only while it still works.
          defaultPassword: job.accountCreated && partner.mustChangePassword ? defaultPassword(job.name) : null,
          existed: !job.accountCreated,
        }
      : null,
    message: null,
  };
  dto.message = messageFor(dto);
  return dto;
}
