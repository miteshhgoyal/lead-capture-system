/**
 * What the bots see and we keep: people starting or blocking a bot, joins and leaves, channel posts and
 * reaction counts. Shared by the company bot and by sub-admins' own bots. Every write is idempotent,
 * because Telegram repeats updates. Only the channel's one connected bot is listened to, so nothing counts twice.
 */
import type { Types } from "mongoose";
import type { TgChatMember, TgChatMemberUpdated, TgMessage, TgReactionCount, TgUpdate } from "@/bot/telegram";
import { dbConnect } from "@/lib/db";
import { ChannelMember, ChannelPost } from "@/lib/models/ChannelStats";
import { TelegramSubscriber } from "@/lib/models/Messaging";
import { TelegramGroup } from "@/lib/models/TelegramGroup";
import { TrackingLink } from "@/lib/models/Tracking";
import { Partner } from "@/lib/models/Partner";
import { descendantsOf, loadTeam } from "@/lib/admin-scope";

const inside = (m?: TgChatMember) => !!m && (["creator", "administrator", "member"].includes(m.status) || (m.status === "restricted" && m.is_member === true));
const at = (sec?: number) => (sec ? new Date(sec * 1000) : new Date());

/** Stores a channel post so views and reactions have something to attach to. */
export async function notePost(channelId: Types.ObjectId, messageId: number, text: string, postedAt: Date): Promise<void> {
  await ChannelPost.updateOne({ channelId, messageId }, { $setOnInsert: { postedAt, text: text.slice(0, 300) } }, { upsert: true });
}

/** The active channel, if this bot is the one connected to it. */
const channelOf = (botKey: string, chatId: number) =>
  TelegramGroup.findOne({ chatId: String(chatId), active: true, ...(botKey === "platform" ? { platformBot: { $ne: false } } : { platformBot: false, managedBotId: botKey }) }).select("_id joinsTrackedSince").lean();

async function onMember(botKey: string, ev: TgChatMemberUpdated): Promise<void> {
  if (ev.chat.type !== "channel") return;
  const was = inside(ev.old_chat_member);
  const is = inside(ev.new_chat_member);
  const userId = ev.new_chat_member.user?.id;
  if (was === is || !userId || ev.new_chat_member.user?.is_bot) return;
  const ch = await channelOf(botKey, ev.chat.id);
  if (!ch) return;
  const when = at(ev.date);
  const who = { channelId: ch._id, telegramUserId: String(userId) };
  if (!ch.joinsTrackedSince) await TelegramGroup.updateOne({ _id: ch._id, joinsTrackedSince: null }, { $set: { joinsTrackedSince: when } });

  if (is) {
    // Only the bot that made the invite link sees it in full.
    const invite = ev.invite_link?.invite_link;
    const link = invite ? await TrackingLink.findOne({ inviteUrl: invite, channelId: ch._id }).select("_id").lean() : null;
    await ChannelMember.updateOne({ ...who, joinedAt: when }, link ? { $set: { linkId: link._id } } : { $setOnInsert: { leftAt: null } }, { upsert: true });
    return;
  }
  if (await ChannelMember.exists({ ...who, leftAt: when })) return; // repeated update
  const open = await ChannelMember.findOneAndUpdate({ ...who, leftAt: null, joinedAt: { $ne: null, $lte: when } }, { $set: { leftAt: when } }, { sort: { joinedAt: -1 } });
  if (!open) await ChannelMember.updateOne({ ...who, joinedAt: null }, { $set: { leftAt: when } }, { upsert: true });
}

async function onReactions(botKey: string, r: TgReactionCount): Promise<void> {
  const ch = await channelOf(botKey, r.chat.id);
  if (!ch) return;
  const list = r.reactions.map((x) => ({ emoji: x.type.emoji ?? (x.type.type === "paid" ? "⭐" : "custom"), count: x.total_count }));
  // Unknown posts are skipped: we would not know when they were posted.
  await ChannelPost.updateOne({ channelId: ch._id, messageId: r.message_id }, { $set: { reactions: list.reduce((n, x) => n + x.count, 0), reactionList: list } });
}

/** "/start", "/start <tracking code>" and "/stop" in a private chat. */
async function onPrivate(botKey: string, owner: Types.ObjectId | null, msg: TgMessage): Promise<boolean> {
  const user = msg.from;
  const m = /^\/(start|stop)(?:@\w+)?(?:\s+(\S+))?/i.exec(msg.text ?? "");
  if (!user || user.is_bot || !m) return false;
  const key = { botKey, telegramUserId: String(user.id) };
  if (m[1].toLowerCase() === "stop") {
    await TelegramSubscriber.updateOne(key, { $set: { status: "blocked", blockedAt: new Date() } });
    return false;
  }
  // Connecting a channel is not signing up for messages.
  if (m[2]?.startsWith("connect_")) return false;
  const code = m[2]?.toLowerCase();
  const link = code && /^[a-z0-9]{8,16}$/.test(code) ? await TrackingLink.findOne({ code, kind: "bot", botKey }).select("_id partnerId").lean() : null;
  const partnerId = link?.partnerId && (await partnerBelongsTo(link.partnerId, owner)) ? link.partnerId : null;
  const profile = { username: user.username ?? null, firstName: user.first_name?.slice(0, 100) ?? null, status: "active", blockedAt: null };
  await TelegramSubscriber.updateOne(key, { $set: profile, $setOnInsert: { ownerAdminId: owner, startedAt: new Date() } } as never, { upsert: true });
  // First partner link wins; someone who came without one can still be attributed later.
  if (partnerId) await TelegramSubscriber.updateOne({ ...key, partnerId: null }, { $set: { partnerId, linkId: link!._id } });
  return true;
}

/** A sub-admin's bot can only bring in people for partners below that sub-admin. */
async function partnerBelongsTo(partnerId: Types.ObjectId, owner: Types.ObjectId | null): Promise<boolean> {
  const p = await Partner.findById(partnerId).select("createdByAdminId").lean();
  if (!p) return false;
  if (!owner) return true;
  return !!p.createdByAdminId && descendantsOf(String(owner), await loadTeam()).has(String(p.createdByAdminId));
}

/** Returns true when somebody just subscribed. `owner`: sub-admin who owns the bot (null = the admin's side). */
export async function recordUpdate(botKey: string, owner: Types.ObjectId | null, u: TgUpdate): Promise<boolean> {
  const priv = u.message?.chat.type === "private" ? u.message : null;
  const statusChange = u.my_chat_member?.chat.type === "private" ? u.my_chat_member : null;
  if (!priv && !statusChange && !u.chat_member && !u.channel_post && !u.message_reaction_count) return false;
  if (priv && !/^\/(start|stop)\b/i.test(priv.text ?? "")) return false;
  await dbConnect();
  if (priv) return onPrivate(botKey, owner, priv);
  if (statusChange) {
    if (!inside(statusChange.new_chat_member)) {
      await TelegramSubscriber.updateOne({ botKey, telegramUserId: String(statusChange.chat.id) }, { $set: { status: "blocked", blockedAt: at(statusChange.date) } });
    }
  } else if (u.chat_member) await onMember(botKey, u.chat_member);
  else if (u.message_reaction_count) await onReactions(botKey, u.message_reaction_count);
  else if (u.channel_post) {
    const p = u.channel_post;
    const ch = await channelOf(botKey, p.chat.id);
    if (ch) await notePost(ch._id, p.message_id, p.text ?? p.caption ?? "(media)", at(p.date));
  }
  return false;
}
