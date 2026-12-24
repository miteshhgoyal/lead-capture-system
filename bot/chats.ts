/**
 * Where the bot is: added to / removed from groups and channels, group → supergroup migrations,
 * "/start TOKEN" group links, and leaving stranger-added groups nobody linked (sweeper).
 *
 *   channel, bot made admin with "Post messages" → CRM connect (matched to the partner's open Connect session)
 *   group added by OWNER_ID                       → owner group (owner menu)
 *   group added by anyone else                    → pending: notice, then left after LINK_TIMEOUT unless linked
 *   removed / kicked / rights lost                → forgotten, CRM marks it disconnected
 */
import { linkTimeoutMs, ownerId } from "./config";
import { crm } from "./crm";
import { repo } from "./repo";
import * as tg from "./telegram";
import { ChatMigrated, TelegramError, type TgChatMemberUpdated, type TgMessage } from "./telegram";

const errText = (e: unknown) => (e instanceof Error ? e.message : String(e));
const isGroup = (t?: string) => t === "group" || t === "supergroup";

export async function trackChat(ev: TgChatMemberUpdated): Promise<void> {
  const chat = ev.chat;
  const cid = String(chat.id);
  const title = chat.title || cid;
  const m = ev.new_chat_member;

  if (chat.type === "channel") {
    const canPost = m.status === "creator" || (m.status === "administrator" && m.can_post_messages === true);
    if (canPost) {
      const r = await crm().connect({
        chatId: cid,
        chatType: "channel",
        title,
        username: chat.username ?? null,
        addedBy: ev.from?.id ?? null,
        addedByName: ev.from?.username ?? null,
      });
      if (r.ok) await crm().updated(cid, { title, username: chat.username ?? null });
      // One bot per channel: the connected one stays, this one goes.
      if (!r.ok && r.error === "other_bot") await tg.leaveChat(cid).catch(() => undefined);
      if (r.tell && ev.from) await tg.sendMessage(ev.from.id, r.message).catch(() => undefined);
      console.info(`[bot] channel ${title}: ${r.ok ? `connected to ${r.partnerName}` : r.error}`);
    } else {
      // left, kicked, or still admin but without "Post messages"
      await crm().removed(cid, m.status === "administrator" ? "bot_removed_or_blocked" : "removed_from_group");
      console.info(`[bot] channel ${title}: bot can no longer post (${m.status})`);
    }
    return;
  }
  if (!isGroup(chat.type)) return;

  if (m.status === "member" || m.status === "administrator") {
    if (await crm().isLinked(cid)) {
      await crm().updated(cid, { title });
      return;
    }
    if (await repo().chats.get(cid)) {
      await repo().chats.setTitle(cid, title);
      return;
    }
    if (ev.from && ev.from.id === ownerId()) {
      await repo().chats.put({ chatId: cid, title, kind: "owner" });
      console.info(`[bot] added to ${title} by the owner`);
      return;
    }
    await repo().chats.put({ chatId: cid, title, kind: "pending", addedBy: ev.from?.id ?? null });
    console.info(`[bot] added to ${title} by someone else, waiting for a CRM link`);
    await tg
      .sendMessage(
        cid,
        "Hi! I'm not connected to an account yet. A group admin can connect me with the " +
          "'Connect Telegram group' button in the CRM dashboard. " +
          `If that doesn't happen within ${Math.max(1, Math.floor(linkTimeoutMs() / 60_000))} minutes I'll leave this group.`
      )
      .catch(() => undefined);
  } else if (m.status === "left" || m.status === "kicked") {
    console.info(`[bot] removed from ${title}`);
    await repo().chats.remove(cid);
    await crm().removed(cid, "removed_from_group");
  }
}

/** A group became a supergroup: everything follows the new chat id. */
export async function migrateChat(oldId: string | number, newId: string | number): Promise<void> {
  await repo().chats.move(String(oldId), String(newId));
  await crm().migrated(String(oldId), String(newId));
}

const TOKEN_RE = /^[A-Za-z0-9_-]{16,64}$/;
const ANONYMOUS_ADMIN_ID = 1087968824; // Telegram's placeholder user for "send as anonymous admin"

/** "/start TOKEN" inside a group (after t.me/BOT?startgroup=TOKEN). Only a group admin can connect a group. */
export async function linkGroup(msg: TgMessage, args: string[]): Promise<void> {
  const chat = msg.chat;
  const user = msg.from;
  if (!args.length) return; // plain /start in a group: say nothing
  const reply = (text: string) => tg.sendMessage(chat.id, text);
  const token = args[0];
  if (!TOKEN_RE.test(token)) return void (await reply("That connect link is not valid. Please generate a new one in the CRM."));
  if (!user || user.id === ANONYMOUS_ADMIN_ID || msg.sender_chat) {
    return void (await reply("Please send this from your own account, not as an anonymous admin."));
  }
  let member: tg.TgChatMember;
  try {
    member = await tg.getChatMember(chat.id, user.id);
  } catch (e) {
    if (!(e instanceof TelegramError)) throw e;
    return void (await reply("I could not check your permissions here. Please make me an admin and try again."));
  }
  if (member.status !== "creator" && member.status !== "administrator") return void (await reply("Only a group admin can connect this group."));

  const cid = String(chat.id);
  let r: Awaited<ReturnType<ReturnType<typeof crm>["connect"]>>;
  try {
    r = await crm().connect({
      chatId: cid,
      chatType: chat.type === "supergroup" ? "supergroup" : "group",
      title: chat.title || cid,
      username: chat.username ?? null,
      addedBy: user.id,
      addedByName: user.username ?? null,
      token,
    });
  } catch (e) {
    console.error("[bot] CRM connect failed:", errText(e));
    return void (await reply("I could not reach the CRM right now. Please try the connect link again in a minute."));
  }
  if (!r.ok) return void (await reply(r.message || "This connect link is invalid, already used or expired. Generate a new one in the CRM."));
  await repo().chats.remove(cid); // no longer pending
  console.info(`[bot] linked group ${chat.title}`);
  await reply(`✅ Connected to ${r.partnerName}'s account. Messages will be posted here after they are approved in the CRM.`);
}

/** Leaves groups that were added by a stranger and never linked. Safe to run from several places at once. */
export async function sweep(): Promise<number> {
  let left = 0;
  for (;;) {
    const p = await repo().chats.takeExpiredPending(new Date(Date.now() - linkTimeoutMs()));
    if (!p) return left;
    await tg.sendMessage(p.chatId, "No one connected me to an account in time, so I'm leaving this group.").catch(() => undefined);
    try {
      await tg.leaveChat(p.chatId);
    } catch (e) {
      if (e instanceof ChatMigrated) await tg.leaveChat(e.newChatId).catch(() => undefined);
      else console.warn(`[bot] could not leave ${p.title}:`, errText(e));
    }
    left++;
    console.info(`[bot] left unlinked group ${p.title}`);
  }
}
