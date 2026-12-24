/**
 * Collects channel numbers and writes one snapshot per channel and day (app timezone; the day's last one wins).
 *   user session  followers, views, forwards, reactions, joins/leaves per day (Telegram's statistics)
 *   bot           followers; joins, leaves, posts and reaction counts arrive as updates (events.ts)
 * What neither can provide stays null.
 */
import { isValidObjectId, type Types } from "mongoose";
import { dayOf } from "@/lib/app-time";
import { getScope, scopeIds } from "@/lib/admin-scope";
import { dbConnect } from "@/lib/db";
import { ChannelDay, ChannelPost, PostDay, TelegramSession } from "@/lib/models/ChannelStats";
import { Partner } from "@/lib/models/Partner";
import { TelegramGroup, type ITelegramGroup } from "@/lib/models/TelegramGroup";
import { botKeyOf, callBot } from "./bots";
import { mtprotoReady, openSource, SessionExpired, type SourceChannel } from "./mtproto";

const EVERY_MS = 3 * 3600_000;
type Channel = Pick<ITelegramGroup, "_id" | "chatId" | "platformBot" | "managedBotId">;

async function saveDay(channelId: Types.ObjectId, day: string, set: Record<string, unknown>): Promise<void> {
  await ChannelDay.updateOne({ channelId, day }, { $set: { ...set, at: new Date() } }, { upsert: true });
}

export async function saveSource(channelId: Types.ObjectId, data: SourceChannel, now = new Date()): Promise<void> {
  const day = dayOf(now);
  if (data.posts.length) {
    await ChannelPost.bulkWrite(
      data.posts.map((p) => ({
        updateOne: {
          filter: { channelId, messageId: p.messageId },
          update: { $set: { postedAt: p.postedAt, text: p.text, views: p.views, forwards: p.forwards, reactions: p.reactions, reactionList: p.reactionList, syncedAt: now } },
          upsert: true,
        },
      })) as never,
      { ordered: false }
    );
    await PostDay.bulkWrite(
      data.posts.map((p) => ({
        updateOne: { filter: { channelId, messageId: p.messageId, day }, update: { $set: { views: p.views, forwards: p.forwards, reactions: p.reactions } }, upsert: true },
      })) as never,
      { ordered: false }
    );
  }
  const sum = (k: "views" | "forwards" | "reactions") => {
    const vals = data.posts.map((p) => p[k]).filter((v): v is number => v !== null);
    return vals.length ? vals.reduce((a, b) => a + b, 0) : null;
  };
  for (const d of data.days ?? []) await saveDay(channelId, d.day, { joins: d.joins, leaves: d.leaves });
  await saveDay(channelId, day, {
    ...(data.followers !== null ? { followers: data.followers } : {}),
    views: sum("views"), forwards: sum("forwards"), reactions: sum("reactions"), posts: data.posts.length,
  });
}

/** Active channels a session's owner may see (null = the admin: all). */
async function channelsFor(ownerAdminId: Types.ObjectId | null | undefined): Promise<Channel[]> {
  const base = { active: true, chatType: "channel" as const };
  const fields = "chatId platformBot managedBotId";
  if (!ownerAdminId) return TelegramGroup.find(base).select(fields).lean();
  const ids = scopeIds(await getScope({ email: "", id: String(ownerAdminId), role: "subadmin" }));
  const partners = await Partner.find({ createdByAdminId: { $in: ids } }).distinct("_id");
  return TelegramGroup.find({ ...base, $or: [{ partnerId: { $in: partners } }, { partnerId: null, ownerAdminId: { $in: ids } }] }).select(fields).lean();
}

/** One session, claimed so the same Telegram login is never used twice at once. Returns channels read. */
export async function syncSession(id: string, opts: { minGapMs: number; budgetMs: number }): Promise<{ ok: boolean; channels: number; error?: string }> {
  await dbConnect();
  const now = new Date();
  const s = await TelegramSession.findOneAndUpdate(
    { _id: id, status: "active", $or: [{ lastSyncAt: null }, { lastSyncAt: { $lt: new Date(now.getTime() - opts.minGapMs) } }] },
    { $set: { lastSyncAt: now } }
  ).select("+sessionEnc ownerAdminId").lean();
  if (!s) return { ok: false, channels: 0, error: "Synced a moment ago. Try again in a few minutes." };
  const until = Date.now() + opts.budgetMs;
  let n = 0;
  let src: Awaited<ReturnType<typeof openSource>> | null = null;
  try {
    src = await openSource(s.sessionEnc);
    const [mine, channels] = [await src.adminChannels(), await channelsFor(s.ownerAdminId)];
    // Longest-waiting channels first, so a cut-off run continues with the others next time.
    const todo = channels.filter((c) => mine.has(c.chatId));
    const synced = new Map((await TelegramGroup.find({ _id: { $in: todo.map((c) => c._id) } }).select("statsSyncedAt").lean()).map((c) => [String(c._id), c.statsSyncedAt?.getTime() ?? 0]));
    todo.sort((a, b) => synced.get(String(a._id))! - synced.get(String(b._id))!);
    for (const c of todo) {
      if (Date.now() > until) break;
      try {
        await saveSource(c._id, await src.read(c.chatId));
        await TelegramGroup.updateOne({ _id: c._id }, { $set: { statsSyncedAt: new Date(), statsError: null } });
        n++;
      } catch (e) {
        if (e instanceof SessionExpired) throw e;
        await TelegramGroup.updateOne({ _id: c._id }, { $set: { statsError: "Telegram did not return statistics for this channel" } });
      }
    }
    await TelegramSession.updateOne({ _id: s._id }, { $set: { lastError: todo.length ? null : "This account is not an admin of any connected channel" } });
    return { ok: true, channels: n };
  } catch (e) {
    const expired = e instanceof SessionExpired;
    const error = expired ? "Telegram signed this account out. Connect it again." : "Telegram could not be reached";
    await TelegramSession.updateOne({ _id: s._id }, { $set: { lastError: error, ...(expired ? { status: "expired" } : {}) } });
    return { ok: false, channels: n, error };
  } finally {
    await src?.close().catch(() => undefined);
  }
}

/** Follower counts through the bots, for channels whose last snapshot is old. */
export async function syncFollowersByBot(opts: { budgetMs: number }): Promise<number> {
  await dbConnect();
  const until = Date.now() + opts.budgetMs;
  const today = dayOf(Date.now());
  const fresh = new Date(Date.now() - EVERY_MS);
  const recent = new Set((await ChannelDay.find({ day: today, at: { $gt: fresh }, followers: { $ne: null } }).distinct("channelId")).map(String));
  const list = await TelegramGroup.find({ active: true, chatType: "channel" }).select("chatId platformBot managedBotId joinsTrackedSince").lean();
  let n = 0;
  for (const c of list) {
    if (Date.now() > until) break;
    const botKey = botKeyOf(c);
    if (recent.has(String(c._id)) || !botKey || (botKey !== "platform" && !isValidObjectId(botKey))) continue;
    try {
      const followers = await callBot<number>(botKey, "getChatMemberCount", { chat_id: c.chatId }, 10_000);
      if (typeof followers === "number") {
        await saveDay(c._id, today, { followers });
        n++;
      }
      // The bot answered, so from now on it reports joins and leaves too.
      if (!c.joinsTrackedSince) await TelegramGroup.updateOne({ _id: c._id, joinsTrackedSince: null }, { $set: { joinsTrackedSince: new Date() } });
    } catch {
      /* no snapshot for today: shown as not available */
    }
    await new Promise((r) => setTimeout(r, 40));
  }
  return n;
}

/** Timer and cron entry point. */
export async function syncDueStats(budgetMs: number): Promise<{ sessions: number; followers: number }> {
  await dbConnect();
  let sessions = 0;
  if (mtprotoReady()) {
    const due = await TelegramSession.find({ status: "active", $or: [{ lastSyncAt: null }, { lastSyncAt: { $lt: new Date(Date.now() - EVERY_MS) } }] }).sort({ lastSyncAt: 1 }).limit(3).select("_id").lean();
    for (const s of due) if ((await syncSession(String(s._id), { minGapMs: EVERY_MS, budgetMs: budgetMs / 4 })).ok) sessions++;
  }
  return { sessions, followers: await syncFollowersByBot({ budgetMs: budgetMs / 4 }) };
}
