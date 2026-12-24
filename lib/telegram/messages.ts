/**
 * Telegram manager: who a message reaches, and sending it.
 *
 * Audience rules (always applied on the server, and applied again right before a scheduled message goes out):
 *   sub-admin  only partners below them, through the company bot or a bot that belongs to them or someone below them
 *   admin      any sub-admins' users, the admin's own users, self-registered users
 * Each recipient is a row, claimed atomically, so two workers never send the same one. When Telegram's answer
 * is lost the row becomes "unconfirmed" and is not retried on its own: that could deliver it twice.
 */
import { isValidObjectId, Types } from "mongoose";
import { botToken } from "@/bot/config";
import { BadRequest, Forbidden, NetworkError, RetryAfter, TelegramError, type TgMessage } from "@/bot/telegram";
import { getScope, ownerFilter, ownerKeyOf, partnerFilter, type AdminScope } from "@/lib/admin-scope";
import { dbConnect } from "@/lib/db";
import { AdminUser } from "@/lib/models/AdminUser";
import { BotPace, ManagedBot, MessageRecipient, TelegramMessage, TelegramSubscriber, type IMessageRecipient, type ITelegramMessage, type MessageAudience } from "@/lib/models/Messaging";
import { Partner } from "@/lib/models/Partner";
import { TelegramGroup } from "@/lib/models/TelegramGroup";
import { ensureLink, goUrl } from "@/lib/tracking";
import { MediaFile, type IMediaFile } from "@/lib/models/MediaFile";
import { keepFiles, mediaSender } from "./media";
import { mediaProblem } from "./media-rules";
import { botKeyOf, callBot, PLATFORM } from "./bots";
import { notePost } from "./events";

export const MAX_TEXT = 3500;

export class AudienceError extends Error {
  constructor(message: string, readonly status = 403) {
    super(message);
  }
}

export type Recipient = Pick<IMessageRecipient, "key" | "kind" | "chatId" | "name" | "botKey" | "ownerKey"> & { partnerId: Types.ObjectId | null; channelId: Types.ObjectId | null };

/** Groups this viewer may tick. */
export const allowedGroups = (s: AdminScope): string[] => [...s.team.map((m) => m.id), ...(s.all ? ["admin", "self"] : [])];

export async function resolveAudience(scope: AdminScope, a: MessageAudience): Promise<Recipient[]> {
  const allowed = new Set(allowedGroups(scope));
  if (a.groups.some((g) => !allowed.has(g))) throw new AudienceError("You can only message people below you.");
  if (a.partnerIds.some((id) => !isValidObjectId(id))) throw new AudienceError("Unknown partner", 400);
  await dbConnect();
  const groups = new Set(a.groups);
  const only = new Set(a.partnerIds.map(String));
  const teamIds = new Set(scope.team.map((m) => m.id));

  const partners = await Partner.find(partnerFilter(scope)).select("name createdBy createdByAdminId isActive").lean();
  const inScope = new Map(partners.map((p) => [String(p._id), p]));
  if ([...only].some((id) => !inScope.has(id))) throw new AudienceError("You can only message people below you.");
  const selected = new Map(
    partners.filter((p) => p.isActive !== false && groups.has(ownerKeyOf(p, teamIds)) && (!only.size || only.has(String(p._id)))).map((p) => [String(p._id), p])
  );
  // People and channels without a partner count under the sub-admin (or admin) whose bot they came through.
  const looseKey = (owner: unknown) => {
    const k = owner ? String(owner) : "admin";
    return !only.size && groups.has(k) ? k : null;
  };

  const bots = await ManagedBot.find({ ...ownerFilter(scope), active: true }).select("_id").lean();
  const usable = new Set(bots.map((b) => String(b._id)));
  if (botToken()) usable.add(PLATFORM);

  const out = new Map<string, Recipient>();
  if (a.users && usable.size) {
    const subs = await TelegramSubscriber.find({ status: "active", botKey: { $in: [...usable] } }).sort({ startedAt: -1 }).lean();
    // Someone who started several bots gets one message; the company bot goes first.
    subs.sort((x, y) => Number(y.botKey === PLATFORM) - Number(x.botKey === PLATFORM));
    for (const s of subs) {
      const p = s.partnerId ? selected.get(String(s.partnerId)) : undefined;
      const ownerKey = s.partnerId ? (p ? ownerKeyOf(p, teamIds) : null) : looseKey(s.ownerAdminId);
      const key = `u:${s.telegramUserId}`;
      if (!ownerKey || out.has(key)) continue;
      out.set(key, { key, kind: "user", chatId: s.telegramUserId, name: s.firstName || s.username || "", botKey: s.botKey, ownerKey, partnerId: s.partnerId ?? null, channelId: null });
    }
  }
  if (a.channels && usable.size) {
    const chans = await TelegramGroup.find({ active: true, chatType: "channel" }).select("chatId title partnerId ownerAdminId platformBot managedBotId").lean();
    for (const c of chans) {
      const p = c.partnerId ? selected.get(String(c.partnerId)) : undefined;
      const ownerKey = c.partnerId ? (p ? ownerKeyOf(p, teamIds) : null) : looseKey(c.ownerAdminId);
      const botKey = botKeyOf(c);
      if (!ownerKey || !botKey || !usable.has(botKey)) continue;
      out.set(`c:${c.chatId}`, { key: `c:${c.chatId}`, kind: "channel", chatId: c.chatId, name: c.title, botKey, ownerKey, partnerId: c.partnerId ?? null, channelId: c._id });
    }
  }
  return [...out.values()];
}

export function countRecipients(list: Recipient[]) {
  const byGroup: Record<string, number> = {};
  for (const r of list) byGroup[r.ownerKey] = (byGroup[r.ownerKey] ?? 0) + 1;
  const users = list.filter((r) => r.kind === "user").length;
  return { total: list.length, users, channels: list.length - users, byGroup };
}

// ---------------------------------------------------------------- sending

const LOCK_MS = 90_000;
const MAX_ATTEMPTS = 6;
const WORKERS = 5;
/** Telegram allows about 30 messages a second per bot; stay below it. */
const GAP_MS = 45;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, Math.max(0, ms)));
/** Takes the bot's next free slot. Kept in the database, so all server processes together stay below the limit. */
async function pace(botKey: string): Promise<void> {
  for (let i = 0; ; i++) {
    try {
      const p = await BotPace.findOneAndUpdate(
        { _id: botKey },
        [{ $set: { next: { $add: [{ $max: ["$next", "$$NOW"] }, GAP_MS] }, now: "$$NOW" } }],
        { upsert: true, returnDocument: "after", updatePipeline: true }
      ).lean();
      return void (await sleep(p!.next.getTime() - GAP_MS - p!.now.getTime()));
    } catch (e) {
      if ((e as { code?: number }).code !== 11000 || i >= 3) throw e;
    }
  }
}
/** One turn. The company bot is shared: a big message must not make everybody else wait until it is done. */
const TURN_MS = 5000;

/** The scope of whoever wrote the message, as it is now. null = they may not send any more. */
async function senderScope(ownerAdminId: Types.ObjectId | null | undefined): Promise<AdminScope | null> {
  if (!ownerAdminId) return getScope({ email: "", role: "admin" });
  const u = await AdminUser.findById(ownerAdminId).select("role isActive email").lean();
  return u && u.role === "subadmin" && u.isActive !== false ? getScope({ email: u.email, id: String(u._id), role: "subadmin" }) : null;
}

async function personalText(text: string, r: Pick<IMessageRecipient, "name" | "partnerId" | "kind" | "ownerKey">, cache: Map<string, Record<string, string>>): Promise<string> {
  if (!/\{(name|partner|page|bynix)\}/.test(text)) return text;
  const k = String(r.partnerId ?? r.ownerKey);
  let v = cache.get(k);
  if (!v) {
    const p = r.partnerId ? await Partner.findById(r.partnerId).select("name").lean() : null;
    const owner = isValidObjectId(r.ownerKey) ? r.ownerKey : null;
    v = {
      partner: p?.name ?? "",
      page: text.includes("{page}") && p ? goUrl((await ensureLink({ kind: "page", partnerId: p._id })).code) : "",
      bynix: text.includes("{bynix}") ? goUrl((await ensureLink({ kind: "bynix", partnerId: p?._id ?? null, ownerAdminId: p ? null : owner })).code) : "",
    };
    cache.set(k, v);
  }
  const vals: Record<string, string> = { ...v, name: r.kind === "user" ? r.name || "there" : v.partner || r.name };
  return text.replace(/\{(name|partner|page|bynix)\}/g, (_, f: string) => vals[f] ?? "");
}

async function sendOne(m: ITelegramMessage, r: IMessageRecipient, cache: Map<string, Record<string, string>>, sendMedia: ReturnType<typeof mediaSender> | null): Promise<void> {
  const set = (status: IMessageRecipient["status"], extra: Partial<IMessageRecipient> = {}) =>
    MessageRecipient.updateOne({ _id: r._id, status: "sending" }, { $set: { status, lockedAt: null, error: null, ...extra } });
  let text: string;
  try {
    text = await personalText(m.text, r, cache);
    for (let i = 0; i < Math.max(1, m.media?.length ?? 0); i++) await pace(r.botKey);
  } catch {
    await set("failed", { error: "Could not prepare the message" });
    return;
  }
  try {
    const sent = sendMedia ? { message_id: (await sendMedia(r.botKey, r.chatId, text))[0] } : await callBot<TgMessage>(r.botKey, "sendMessage", { chat_id: r.chatId, text });
    await set("sent", { sentAt: new Date(), telegramMessageId: sent.message_id });
    if (r.kind === "channel" && r.channelId) {
      await notePost(r.channelId, sent.message_id, text || "(media)", new Date()).catch(() => undefined);
      await TelegramGroup.updateOne({ _id: r.channelId }, { $set: { lastSentAt: new Date(), lastSentText: text.slice(0, 500) }, $inc: { sentCount: 1 } }).catch(() => undefined);
    }
  } catch (e) {
    if (e instanceof RetryAfter) {
      const nextAt = new Date(Date.now() + (e.retryAfter + 1) * 1000);
      if (r.attempts >= MAX_ATTEMPTS) return void (await set("failed", { error: "Telegram's sending limit was hit too many times" }));
      await set("queued", { nextAt, error: "Waiting for Telegram's sending limit" });
      // A channel's limit is its own; a limit on people is the whole bot's, so everything it still has to send waits.
      await MessageRecipient.updateMany({ status: "queued", botKey: r.botKey, ...(r.kind === "channel" ? { chatId: r.chatId } : {}), nextAt: { $lt: nextAt } }, { $set: { nextAt } });
    } else if (e instanceof Forbidden) {
      if (r.kind === "user") {
        await set("blocked", { error: "Blocked the bot" });
        await TelegramSubscriber.updateOne({ botKey: r.botKey, telegramUserId: r.chatId }, { $set: { status: "blocked", blockedAt: new Date() } });
      } else await set("failed", { error: "The bot can't post in this channel any more" });
    } else if (e instanceof NetworkError || (e instanceof TelegramError && e.code >= 500)) {
      await set("unconfirmed", { error: "Telegram did not confirm. It may have been delivered." });
    } else if (e instanceof TelegramError && (e.code === 401 || e.code === 404)) {
      const error = "The bot's token no longer works";
      await set("failed", { error });
      if (r.botKey !== PLATFORM) await ManagedBot.updateOne({ _id: r.botKey }, { $set: { webhookOk: false, lastError: `${error}. Connect the bot again.` } });
      await MessageRecipient.updateMany({ messageId: m._id, status: "queued", botKey: r.botKey }, { $set: { status: "failed", error } });
    } else {
      const bad = e instanceof BadRequest || e instanceof TelegramError ? e.message : "Could not send";
      await set("failed", { error: bad.slice(0, 200) });
    }
  }
}

async function prepare(m: ITelegramMessage): Promise<string | null> {
  const scope = await senderScope(m.ownerAdminId);
  if (!scope) return "The sender's account is no longer active";
  let list: Recipient[];
  try {
    list = await resolveAudience(scope, m.audience);
  } catch (e) {
    if (e instanceof AudienceError) return "The audience is no longer allowed for this sender";
    throw e;
  }
  if (!list.length) return "Nobody to send to";
  for (let i = 0; i < list.length; i += 1000) {
    await MessageRecipient.bulkWrite(
      list.slice(i, i + 1000).map((r) => ({
        updateOne: { filter: { messageId: m._id, key: r.key }, update: { $setOnInsert: { ...r, messageId: m._id, status: "queued", attempts: 0, nextAt: new Date() } }, upsert: true },
      })) as never,
      { ordered: false }
    );
  }
  await TelegramMessage.updateOne({ _id: m._id }, { $set: { prepared: true, "counts.total": list.length } });
  return null;
}

async function tally(id: Types.ObjectId) {
  const rows = await MessageRecipient.aggregate<{ _id: string; n: number }>([{ $match: { messageId: id } }, { $group: { _id: "$status", n: { $sum: 1 } } }]);
  const n = Object.fromEntries(rows.map((r) => [r._id, r.n])) as Record<string, number>;
  const counts = { total: rows.reduce((t, r) => t + r.n, 0), sent: n.sent ?? 0, failed: n.failed ?? 0, blocked: n.blocked ?? 0, unconfirmed: n.unconfirmed ?? 0 };
  return { counts, left: (n.queued ?? 0) + (n.sending ?? 0) };
}

/** Works on one message this process has locked. */
async function deliver(m: ITelegramMessage, until: number): Promise<void> {
  let lock = m.lockedAt!;
  const mine = () => ({ _id: m._id, status: "sending" as const, lockedAt: lock });
  if (!m.prepared) {
    const problem = await prepare(m);
    if (problem) return void (await TelegramMessage.updateOne(mine(), { $set: { status: "failed", error: problem, finishedAt: new Date(), lockedAt: null } }));
  }
  // Left behind by a process that died mid-send: it may have gone out.
  await MessageRecipient.updateMany(
    { messageId: m._id, status: "sending", lockedAt: { $lt: new Date(Date.now() - LOCK_MS) } },
    { $set: { status: "unconfirmed", lockedAt: null, error: "Sending was interrupted. It may have been delivered." } }
  );

  let sendMedia: ReturnType<typeof mediaSender> | null = null;
  if (m.media?.length) {
    const files = await MediaFile.find({ _id: { $in: m.media }, ready: true }).lean();
    const ordered = m.media.map((id) => files.find((f) => String(f._id) === id)).filter((f) => !!f);
    if (ordered.length !== m.media.length) {
      await MessageRecipient.updateMany({ messageId: m._id, status: "queued" }, { $set: { status: "failed", error: "An attached file is no longer available" } });
    } else sendMedia = mediaSender(ordered as IMediaFile[]);
  }
  const cache = new Map<string, Record<string, string>>();
  let stop = false;
  const worker = async () => {
    while (!stop && Date.now() < until) {
      const r = await MessageRecipient.findOneAndUpdate(
        { messageId: m._id, status: "queued", nextAt: { $lte: new Date() } },
        { $set: { status: "sending", lockedAt: new Date() }, $inc: { attempts: 1 } },
        { returnDocument: "after" }
      ).lean();
      if (!r) return;
      await sendOne(m, r, cache, sendMedia);
    }
  };
  for (;;) {
    let running = true;
    const heartbeat = (async () => {
      while (running) {
        const next = new Date();
        const held = await TelegramMessage.updateOne(mine(), { $set: { lockedAt: next } }).catch(() => null);
        if (held?.matchedCount) lock = next;
        else if (held) stop = true; // cancelled, or another process took over
        for (let i = 0; i < 10 && running; i++) await sleep(100);
      }
    })();
    await Promise.all(Array.from({ length: WORKERS }, worker));
    running = false;
    await heartbeat;
    const { counts, left } = await tally(m._id);
    if (stop) return void (await TelegramMessage.updateOne({ _id: m._id }, { $set: { counts } }));
    if (!left) {
      const status = counts.sent === counts.total ? "sent" : counts.sent > 0 ? "partial" : "failed";
      return void (await TelegramMessage.updateOne(mine(), { $set: { status, counts, finishedAt: new Date(), lockedAt: null } }));
    }
    const next = await MessageRecipient.findOne({ messageId: m._id, status: "queued" }).sort({ nextAt: 1 }).select("nextAt").lean();
    const wait = next ? next.nextAt.getTime() - Date.now() : 1000;
    if (Date.now() + Math.max(wait, 0) >= until) {
      // Hand over to the next run instead of holding the lock.
      return void (await TelegramMessage.updateOne(mine(), { $set: { counts, lockedAt: null } }));
    }
    await sleep(Math.min(Math.max(wait, 50), 5000));
  }
}

/** Claims the next due message. Senders take turns: whoever was served longest ago goes first. */
async function claimDue(waiting: Types.ObjectId[], onlyId?: string): Promise<ITelegramMessage | null> {
  const now = new Date();
  const due = {
    _id: { ...(onlyId ? { $eq: new Types.ObjectId(onlyId) } : {}), $nin: waiting },
    $or: [
      { status: "scheduled", scheduledAt: { $lte: now } },
      { status: "sending", lockedAt: null },
      { status: "sending", lockedAt: { $lt: new Date(now.getTime() - LOCK_MS) } },
    ],
  };
  const owners = (await TelegramMessage.aggregate<{ _id: Types.ObjectId | null }>([{ $match: due }, { $group: { _id: { $ifNull: ["$ownerAdminId", null] } } }])).map((o) => o._id);
  if (owners.length > 1) {
    const served = await TelegramMessage.aggregate<{ _id: Types.ObjectId | null; at: Date }>([
      { $match: { ownerAdminId: { $in: owners }, servedAt: { $gte: new Date(now.getTime() - 3600_000) } } },
      { $group: { _id: { $ifNull: ["$ownerAdminId", null] }, at: { $max: "$servedAt" } } },
    ]);
    const at = new Map(served.map((s) => [String(s._id), s.at.getTime()]));
    owners.sort((a, b) => (at.get(String(a)) ?? 0) - (at.get(String(b)) ?? 0));
  }
  for (const ownerAdminId of owners) {
    const m = await TelegramMessage.findOneAndUpdate(
      { ...due, ownerAdminId } as never,
      [{ $set: { status: "sending", lockedAt: now, servedAt: now, startedAt: { $ifNull: ["$startedAt", now] } } }],
      { sort: { servedAt: 1, scheduledAt: 1 }, returnDocument: "after", updatePipeline: true }
    ).lean();
    if (m) return m as ITelegramMessage;
  }
  return null;
}

/** Sends everything that is due. Safe to call from several places at once (request, timer, cron). */
export async function runDueMessages(opts: { budgetMs: number; onlyId?: string }): Promise<number> {
  await dbConnect();
  const until = Date.now() + opts.budgetMs;
  let done = 0;
  const waiting: Types.ObjectId[] = [];
  while (Date.now() < until) {
    const m = await claimDue(waiting, opts.onlyId);
    if (!m) return done;
    // Everything left is waiting for Telegram's limit: go on with other messages.
    if (m.prepared) {
      const ready = await MessageRecipient.findOne({ messageId: m._id, $or: [{ status: "queued" }, { status: "sending" }] }).sort({ nextAt: 1 }).select("nextAt").lean();
      if (ready && ready.nextAt.getTime() > Date.now()) {
        await TelegramMessage.updateOne({ _id: m._id, lockedAt: m.lockedAt }, { $set: { lockedAt: null } });
        if (ready.nextAt.getTime() >= until) waiting.push(m._id);
        else await sleep(250);
        continue;
      }
    }
    try {
      await deliver(m, opts.onlyId ? until : Math.min(until, Date.now() + TURN_MS));
    } catch (e) {
      console.error("[messages] delivery stopped:", e instanceof Error ? e.message : e);
      return done; // the lock runs out and another run picks it up
    }
    done++;
    if (opts.onlyId) return done;
  }
  return done;
}

export interface NewMessage {
  text: string;
  media?: string[];
  audience: MessageAudience;
  scheduledAt: Date;
  requestId: string;
  /** Number the sender saw and confirmed. */
  expected: number;
}
export type CreateResult = { ok: true; id: string; total: number } | { ok: false; status: number; error: string; count?: ReturnType<typeof countRecipients> };

export async function createMessage(scope: AdminScope, by: { ownerAdminId: Types.ObjectId | null; email: string }, n: NewMessage): Promise<CreateResult> {
  const media = [...new Set(n.media ?? [])];
  if (media.length) {
    // Only the sender's own finished uploads.
    const files = await MediaFile.find({ _id: { $in: media }, ownerAdminId: by.ownerAdminId, ready: true }).lean();
    if (files.length !== media.length) return { ok: false, status: 400, error: "An attached file is missing or has expired. Attach it again." };
    const problem = mediaProblem(files.map((f) => ({ type: f.mime, size: f.size })));
    if (problem) return { ok: false, status: 400, error: problem };
  }
  const recipients = await resolveAudience(scope, n.audience);
  const count = countRecipients(recipients);
  if (!count.total) return { ok: false, status: 400, error: "Nobody matches this audience. Bots can only message people who pressed Start.", count };
  if (count.total !== n.expected) {
    return { ok: false, status: 409, error: `The audience changed: it now reaches ${count.total}. Check the number and confirm again.`, count };
  }
  try {
    if (media.length) await keepFiles(media, new Date(n.scheduledAt.getTime() + 60 * 86_400_000));
    const m = await TelegramMessage.create({
      text: n.text, media, audience: n.audience, ownerAdminId: by.ownerAdminId, createdBy: by.email, status: "scheduled", scheduledAt: n.scheduledAt,
      requestId: `${String(by.ownerAdminId ?? "admin")}:${n.requestId}`, counts: { total: count.total },
    });
    return { ok: true, id: String(m._id), total: count.total };
  } catch (e) {
    if ((e as { code?: number }).code !== 11000) throw e;
    const m = await TelegramMessage.findOne({ requestId: `${String(by.ownerAdminId ?? "admin")}:${n.requestId}` }).select("_id counts").lean();
    return { ok: true, id: String(m!._id), total: m!.counts.total };
  }
}

/** Cancels a scheduled message, or stops one that is going out (what was sent stays sent). */
export async function cancelMessage(id: string): Promise<boolean> {
  const m = await TelegramMessage.findOneAndUpdate({ _id: id, status: { $in: ["scheduled", "sending"] } }, { $set: { status: "cancelled", finishedAt: new Date(), lockedAt: null } }).lean();
  if (!m) return false;
  await MessageRecipient.updateMany({ messageId: m._id, status: "queued" }, { $set: { status: "cancelled" } });
  return true;
}

/** Tries definite failures again. "Unconfirmed" and "blocked" are left alone. */
export async function retryFailed(id: string): Promise<number> {
  const m = await TelegramMessage.findOne({ _id: id, status: { $in: ["partial", "failed"] }, prepared: true }).select("_id ownerAdminId audience").lean();
  if (!m) return 0;
  // The sender may have lost people since: only those still in their audience are tried again.
  const scope = await senderScope(m.ownerAdminId);
  if (!scope) return 0;
  const current = await resolveAudience(scope, m.audience).catch(() => [] as Recipient[]);
  const byKey = new Map(current.map((r) => [r.key, r]));
  const failed = await MessageRecipient.find({ messageId: m._id, status: "failed" }).select("key").lean();
  const again = failed.filter((r) => byKey.has(r.key));
  if (!again.length) return 0;
  await MessageRecipient.bulkWrite(
    again.map((r) => ({ updateOne: { filter: { _id: r._id, status: "failed" }, update: { $set: { status: "queued", attempts: 0, nextAt: new Date(), error: null, botKey: byKey.get(r.key)!.botKey } } } })) as never
  );
  await TelegramMessage.updateOne({ _id: m._id }, { $set: { status: "sending", lockedAt: null, finishedAt: null, error: null } });
  return again.length;
}
