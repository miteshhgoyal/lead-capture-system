/**
 * Telegram update handlers (bot.py: track_groups, on_migrate, link_group, sweeper, owner commands,
 * on_message, on_callback). Ported 1:1.
 *
 * OWNER MENU (private chat with the bot, OWNER_ID only): send any message → pick groups → each group gets a
 * differently worded version (Gemini) → posted. Commands: /groups /check /status /styles
 * /setstyles a | b | c /resetstyles /cancel
 *
 * CRM: an influencer taps t.me/BOT?startgroup=TOKEN → picks a group → Telegram sends "/start TOKEN" there →
 * the bot checks the sender is a group admin, asks the CRM to validate the token and stores the group as a CRM
 * group. Groups added by strangers are left after LINK_TIMEOUT seconds if nobody links them. The CRM sends with
 * lib/bot.ts; the bot never posts to a CRM group on its own.
 *
 * CRM groups are kept separate from the owner's own groups, so the owner menu can never post into an
 * influencer's group without that influencer's approval in the CRM.
 */
import { DEFAULT_STYLES, linkTimeoutSec, ownerId, rewriteModel } from "./config";
import {
  applyMigration,
  deliver,
  detailView,
  draftView,
  dropGroup,
  edit,
  groupInfo,
  groupsView,
  postCrm,
  sleep,
} from "./core";
import { buildVariants } from "./rewrite";
import { load, rt, save } from "./store";
import * as tg from "./telegram";
import { B, ChatMigrated, TelegramError, markup, type TgCallbackQuery, type TgMessage, type TgUpdate } from "./telegram";

const nowSec = () => Date.now() / 1000;

export async function botMe(): Promise<{ id: number; username: string }> {
  const r = rt();
  if (!r.me) {
    const me = await tg.getMe();
    r.me = { id: me.id, username: me.username };
  }
  return r.me;
}

const isGroup = (t?: string) => t === "group" || t === "supergroup";

function ownerOnly(user: tg.TgUser | undefined, chat: tg.TgChat | undefined): boolean {
  const owner = ownerId();
  return !!owner && user?.id === owner && chat?.type === "private";
}

/** "/start@MyBot TOKEN" → {cmd:"start", args:["TOKEN"]}. null for non-commands or commands for another bot. */
export function parseCommand(msg: TgMessage, botUsername: string): { cmd: string; args: string[] } | null {
  const text = msg.text ?? "";
  const ent = msg.entities?.find((e) => e.type === "bot_command" && e.offset === 0);
  if (!ent) return null;
  const [cmd, at] = text.slice(1, ent.length).split("@");
  if (at && at.toLowerCase() !== botUsername.toLowerCase()) return null;
  const args = text.slice(ent.length).trim().split(/\s+/).filter(Boolean);
  return { cmd: cmd.toLowerCase(), args };
}

const reply = (msg: TgMessage, text: string, kb?: tg.Keyboard) => tg.sendMessage(msg.chat.id, text, kb);

// ------------------------------------------------------------------ group tracking
/** Keep the group lists in sync when the bot is added/removed.
 *  Added by the owner → owner group. Added by anyone else → pending until linked through the CRM. */
export async function trackGroups(ev: NonNullable<TgUpdate["my_chat_member"]>): Promise<void> {
  const chat = ev.chat;
  if (!isGroup(chat.type)) return;
  const data = await load();
  const cid = String(chat.id);
  const title = chat.title || cid;
  const status = ev.new_chat_member.status;
  if (status === "member" || status === "administrator") {
    let known = false;
    for (const key of ["groups", "crm_groups"] as const) {
      if (cid in data[key]) {
        data[key][cid] = title;
        known = true;
      }
    }
    if (known) {
      // nothing else to do
    } else if (ev.from && ev.from.id === ownerId()) {
      data.groups[cid] = title;
      console.info(`[bot] added to ${title} by the owner`);
    } else if (!(cid in data.pending)) {
      data.pending[cid] = { title, added_at: nowSec(), by: ev.from ? ev.from.id : null };
      console.info(`[bot] added to ${title} by someone else, waiting for a CRM link`);
      try {
        await tg.sendMessage(
          chat.id,
          "Hi! I'm not connected to an account yet. A group admin can connect me with the " +
            "'Connect Telegram group' button in the CRM dashboard. " +
            `If that doesn't happen within ${Math.max(1, Math.floor(linkTimeoutSec() / 60))} minutes I'll leave this group.`
        );
      } catch (e) {
        if (!(e instanceof TelegramError)) throw e;
      }
    }
    await save(data);
  } else if (status === "left" || status === "kicked") {
    console.info(`[bot] removed from ${title}`);
    await dropGroup(data, cid);
  }
}

export async function onMigrate(msg: TgMessage): Promise<void> {
  if (msg.migrate_to_chat_id) await applyMigration(await load(), msg.chat.id, msg.migrate_to_chat_id);
}

const TOKEN_RE = /^[A-Za-z0-9_-]{16,64}$/;
const ANONYMOUS_ADMIN_ID = 1087968824; // Telegram's placeholder user for "send as anonymous admin"

/** /start TOKEN sent inside a group (after the influencer picks a group from t.me/BOT?startgroup=TOKEN).
 *  Only a group admin can connect a group. */
export async function linkGroup(msg: TgMessage, args: string[]): Promise<void> {
  const chat = msg.chat;
  const user = msg.from;
  if (!args.length) return; // plain /start in a group: say nothing
  const token = args[0];
  if (!TOKEN_RE.test(token)) {
    await reply(msg, "That connect link is not valid. Please generate a new one in the CRM.");
    return;
  }
  if (!user || user.id === ANONYMOUS_ADMIN_ID || msg.sender_chat) {
    await reply(msg, "Please send this from your own account, not as an anonymous admin.");
    return;
  }
  let member: tg.TgChatMember;
  try {
    member = await tg.getChatMember(chat.id, user.id);
  } catch (e) {
    if (!(e instanceof TelegramError)) throw e;
    await reply(msg, "I could not check your permissions here. Please make me an admin and try again.");
    return;
  }
  if (member.status !== "creator" && member.status !== "administrator") {
    await reply(msg, "Only a group admin can connect this group.");
    return;
  }

  const resp = await postCrm(
    "group_connected",
    {
      token,
      chat_id: String(chat.id),
      chat_type: chat.type,
      title: chat.title || String(chat.id),
      telegram_user_id: user.id,
      telegram_username: user.username ?? null,
    },
    3
  );
  if (resp === null) {
    await reply(msg, "I could not reach the CRM right now. Please try the connect link again in a minute.");
    return;
  }
  if (!resp.ok) {
    await reply(msg, "This connect link is invalid, already used or expired. Generate a new one in the CRM.");
    return;
  }

  const data = await load();
  const cid = String(chat.id);
  data.crm_groups[cid] = chat.title || cid;
  delete data.pending[cid];
  await save(data);
  const name = typeof resp.influencer_name === "string" ? resp.influencer_name : "";
  console.info(`[bot] linked group ${chat.title}`);
  await reply(msg, "✅ Connected" + (name ? ` to ${name}'s account` : "") + ". Messages will be posted here after they are approved in the CRM.");
}

/** Leave groups that were added by a stranger and never linked through the CRM. One pass. */
export async function sweepOnce(): Promise<number> {
  const data = await load();
  const now = nowSec();
  let left = 0;
  for (const [cid, p] of Object.entries({ ...data.pending })) {
    if (now - (p.added_at || 0) < linkTimeoutSec()) continue;
    try {
      await tg.sendMessage(cid, "No one connected me to an account in time, so I'm leaving this group.");
    } catch {
      // ignore
    }
    try {
      await tg.leaveChat(cid);
    } catch (e) {
      if (e instanceof ChatMigrated) {
        await applyMigration(data, cid, e.newChatId);
        continue;
      }
      console.warn(`[bot] could not leave ${p.title}:`, e instanceof Error ? e.message : e);
    }
    delete data.pending[cid];
    await save(data);
    left++;
    console.info(`[bot] left unlinked group ${p.title}`);
  }
  return left;
}

// ------------------------------------------------------------------ owner commands
export async function cmdStart(msg: TgMessage): Promise<void> {
  if (!ownerOnly(msg.from, msg.chat)) {
    if (msg.chat.type === "private") await reply(msg, "To connect a group, use the 'Connect Telegram group' button in the CRM dashboard.");
    return;
  }
  await reply(
    msg,
    "Send me any message. You'll pick the groups, and I'll post a differently-worded version in each.\n\n" +
      "/groups - manage groups (style, custom message, leave, remove)\n" +
      "/check - health check all groups\n" +
      "/status - settings\n" +
      "/styles, /setstyles a | b | c, /resetstyles - style pool\n" +
      "/cancel - cancel the current draft"
  );
}

export async function cmdGroups(msg: TgMessage): Promise<void> {
  if (!ownerOnly(msg.from, msg.chat)) return;
  const [text, kb] = groupsView(await load());
  await reply(msg, text, kb);
}

export async function cmdCheck(msg: TgMessage): Promise<void> {
  if (!ownerOnly(msg.from, msg.chat)) return;
  const data = await load();
  const ids = Object.keys(data.groups);
  if (!ids.length) {
    await reply(msg, "No groups yet.");
    return;
  }
  await reply(msg, `Checking ${ids.length} groups...`);
  const botId = (await botMe()).id;
  const lines: string[] = [];
  for (const cid of ids) {
    const info = await groupInfo(data, cid, botId);
    const title = data.groups[cid] ?? cid;
    if (!info.ok) lines.push(`❌ ${title}: ${info.error}`);
    else if (!info.can_post) lines.push(`⚠️ ${title}: ${info.members} members, bot can't post (${info.status})`);
    else lines.push(`✅ ${title}: ${info.members} members, bot is ${info.status}`);
    await sleep(300);
  }
  await save(data);
  const text = lines.join("\n");
  for (let i = 0; i < text.length; i += 3900) await reply(msg, text.slice(i, i + 3900));
  if (lines.some((l) => l.startsWith("❌"))) await reply(msg, "Tap a ❌ group in /groups to remove it from the list or look at the problem.");
}

export async function cmdStatus(msg: TgMessage): Promise<void> {
  if (!ownerOnly(msg.from, msg.chat)) return;
  const d = await load();
  await reply(
    msg,
    `Groups: ${Object.keys(d.groups).length}\n` +
      `Groups with their own style: ${Object.keys(d.group_styles).length}\n` +
      `Style pool: ${d.styles.length} styles\n` +
      `Rewrite model: ${rewriteModel()}\n\n` +
      `CRM: built into the site\n` +
      `CRM-linked groups: ${Object.keys(d.crm_groups).length}\n` +
      `Waiting to be linked: ${Object.keys(d.pending).length}`
  );
}

export async function cmdStyles(msg: TgMessage): Promise<void> {
  if (!ownerOnly(msg.from, msg.chat)) return;
  const s = (await load()).styles;
  await reply(msg, "Style pool:\n" + s.map((x, i) => `${i + 1}. ${x}`).join("\n"));
}

export async function cmdSetStyles(msg: TgMessage): Promise<void> {
  if (!ownerOnly(msg.from, msg.chat)) return;
  const text = msg.text ?? "";
  const sp = text.indexOf(" ");
  const raw = sp >= 0 ? text.slice(sp + 1) : "";
  const styles = raw
    .split("|")
    .map((s) => s.trim())
    .filter(Boolean);
  if (!styles.length) {
    await reply(msg, "Usage: /setstyles Hinglish casual | Gen Z slang | Formal English");
    return;
  }
  const data = await load();
  data.styles = styles;
  await save(data);
  await reply(msg, `Saved ${styles.length} styles.`);
}

export async function cmdResetStyles(msg: TgMessage): Promise<void> {
  if (!ownerOnly(msg.from, msg.chat)) return;
  const data = await load();
  data.styles = [...DEFAULT_STYLES];
  await save(data);
  await reply(msg, "Styles reset to defaults.");
}

export async function cmdCancel(msg: TgMessage): Promise<void> {
  if (!ownerOnly(msg.from, msg.chat)) return;
  rt().draft = null;
  rt().awaiting = null;
  await reply(msg, "Cancelled.");
}

// ------------------------------------------------------------------ owner message → draft
export async function onMessage(msg: TgMessage): Promise<void> {
  if (!ownerOnly(msg.from, msg.chat) || !msg.text) return;
  const data = await load();
  const text = msg.text;
  const r = rt();

  const awaiting = r.awaiting;
  r.awaiting = null;
  if (awaiting) {
    const [kind, cid] = awaiting;
    if (!(cid in data.groups)) {
      await reply(msg, "That group is no longer in the list.");
      return;
    }
    if (kind === "style") {
      data.group_styles[cid] = text.trim().slice(0, 300);
      await save(data);
      await reply(msg, `Style saved for ${data.groups[cid]}.`, markup([[B("◀ Back to group", `g:${cid}`)]]));
    } else if (kind === "custom") {
      await reply(msg, await deliver({ [cid]: text }));
    }
    return;
  }

  if (!Object.keys(data.groups).length) {
    await reply(msg, "I'm not in any groups yet. Add me to a group first.");
    return;
  }
  const draft = { text, selected: new Set(Object.keys(data.groups)), rewrite: true, variants: null };
  r.draft = draft;
  const [viewText, kb] = draftView(data, draft);
  await reply(msg, viewText, kb);
}

const DRAFT_ACTIONS = new Set(["t", "all", "none", "rw", "pv", "go", "back", "x"]);

export async function onCallback(q: TgCallbackQuery): Promise<void> {
  await tg.answerCallbackQuery(q.id).catch(() => undefined);
  if (!ownerId() || q.from.id !== ownerId()) return;
  const data = await load();
  const raw = q.data ?? "";
  const i = raw.indexOf(":");
  const action = i >= 0 ? raw.slice(0, i) : raw;
  const arg = i >= 0 ? raw.slice(i + 1) : "";
  const r = rt();

  // ---------------- draft (broadcast) actions
  if (DRAFT_ACTIONS.has(action)) {
    const draft = r.draft;
    if (action === "x") {
      r.draft = null;
      await edit(q, "Cancelled.");
      return;
    }
    if (!draft) {
      await edit(q, "This draft expired. Send your message again.");
      return;
    }
    let note = "";
    if (action === "t" && arg in data.groups) {
      if (draft.selected.has(arg)) draft.selected.delete(arg);
      else draft.selected.add(arg);
      draft.variants = null;
    } else if (action === "all") {
      draft.selected = new Set(Object.keys(data.groups));
      draft.variants = null;
    } else if (action === "none") {
      draft.selected = new Set();
      draft.variants = null;
    } else if (action === "rw") {
      draft.rewrite = !draft.rewrite;
      draft.variants = null;
    } else if (action === "pv" || action === "go") {
      const ids = Object.keys(data.groups).filter((c) => draft.selected.has(c));
      if (!ids.length) {
        note = "⚠️ Select at least one group first.";
      } else {
        if (action === "pv" || !draft.variants) {
          await edit(q, `Rewriting for ${ids.length} groups...`);
          let variants: Record<string, string>;
          let failed: boolean;
          if (draft.rewrite) [variants, failed] = await buildVariants(draft.text, data, ids);
          else [variants, failed] = [Object.fromEntries(ids.map((c) => [c, draft.text])), false];
          draft.variants = variants;
          draft.failed = failed;
        }
        const variants = draft.variants!;
        const failed = draft.failed ?? false;
        const warn = failed ? "⚠️ The rewrite failed, so your original text is used. Check the logs.\n\n" : "";
        if (action === "pv") {
          const body = Object.entries(variants)
            .map(([c, m]) => `[${data.groups[c] ?? c}]\n${m}`)
            .join("\n\n");
          await edit(q, `${warn}${body}`, markup([[B("🚀 Send as previewed", "go"), B("◀ Back", "back")]]));
          return;
        }
        await edit(q, `${warn}Sending to ${Object.keys(variants).length} groups...`);
        const report = await deliver(variants);
        r.draft = null;
        await edit(q, `${warn}${report}`);
        return;
      }
    }
    const [viewText, kb] = draftView(data, draft, note);
    await edit(q, viewText, kb);
    return;
  }

  // ---------------- group management actions
  if (action === "gb") {
    const [text, kb] = groupsView(data);
    await edit(q, text, kb);
    return;
  }
  if (!(arg in data.groups)) {
    const [text, kb] = groupsView(data);
    await edit(q, "That group is no longer in the list.\n\n" + text, kb);
    return;
  }
  const cid = arg;
  if (action === "g") {
    const [text, kb] = await detailView(data, cid, (await botMe()).id);
    await edit(q, text, kb);
  } else if (action === "gs") {
    r.awaiting = ["style", cid];
    await edit(
      q,
      `Send the style for ${data.groups[cid]} as your next message.\n` + "Example: Hinglish like a Mumbai trader, short and punchy\n\n/cancel to abort."
    );
  } else if (action === "gc") {
    delete data.group_styles[cid];
    await save(data);
    const [text, kb] = await detailView(data, cid, (await botMe()).id);
    await edit(q, text, kb);
  } else if (action === "gm") {
    r.awaiting = ["custom", cid];
    await edit(
      q,
      `Send the exact message to post in ${data.groups[cid]} as your next message. ` + "It is posted as typed, with no rewriting.\n\n/cancel to abort."
    );
  } else if (action === "gl") {
    await edit(q, `Leave ${data.groups[cid]}? The bot will be removed from that group.`, markup([[B("Yes, leave", `gly:${cid}`), B("No", `g:${cid}`)]]));
  } else if (action === "gly") {
    const title = data.groups[cid];
    let result: string;
    try {
      await tg.leaveChat(cid);
      result = `Left ${title}.`;
    } catch (e) {
      if (!(e instanceof TelegramError)) throw e;
      result = `Could not leave ${title}: ${e.message}`;
    }
    delete data.groups[cid];
    delete data.group_styles[cid];
    await save(data);
    const [text, kb] = groupsView(data);
    await edit(q, `${result}\n\n${text}`, kb);
  } else if (action === "gr") {
    const title = data.groups[cid] ?? cid;
    delete data.groups[cid];
    delete data.group_styles[cid];
    await save(data);
    const [text, kb] = groupsView(data);
    await edit(q, `Removed ${title} from the list (the bot did not leave it).\n\n${text}`, kb);
  }
}
