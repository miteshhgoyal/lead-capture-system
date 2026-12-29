/**
 * Owner menu: OWNER_ID chats with the bot privately.
 *   any message → pick groups → each group gets a differently worded Gemini rewrite → preview / send
 *   /groups (style, custom message, leave, remove) /check /status /styles /setstyles a | b | c /resetstyles /cancel
 * Only the owner's own groups (bot_chats kind "owner") are ever listed here, never a partner's CRM chat.
 * The draft is stored, so it survives restarts and works across server instances.
 */
import { DEFAULT_STYLES, ownerId, rewriteModel, sendDelayMs } from "./config";
import { migrateChat } from "./chats";
import { repo, type ChatRow, type OwnerDraft } from "./repo";
import { buildVariants } from "./rewrite";
import * as tg from "./telegram";
import { B, BadRequest, ChatMigrated, Forbidden, RetryAfter, TelegramError, markup, type Keyboard, type TgCallbackQuery, type TgMessage } from "./telegram";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export function isOwner(user?: tg.TgUser, chat?: tg.TgChat): boolean {
  const owner = ownerId();
  return !!owner && user?.id === owner && chat?.type === "private";
}

const reply = (msg: TgMessage, text: string, kb?: Keyboard) => tg.sendMessage(msg.chat.id, text, kb);

/** Edits the message a button was pressed on; "message is not modified" is not an error. */
async function edit(q: TgCallbackQuery, text: string, kb?: Keyboard): Promise<void> {
  if (!q.message) return;
  try {
    await tg.editMessageText(q.message.chat.id, q.message.message_id, text.slice(0, 4000), kb);
  } catch (e) {
    if (!(e instanceof BadRequest && e.message.toLowerCase().includes("not modified"))) throw e;
  }
}

// ------------------------------------------------------------------ helpers
const short = (text: string, n = 28) => (text.length <= n ? text : text.slice(0, n - 1) + "…");

export function label(chats: ChatRow[], c: ChatRow): string {
  const dup = chats.filter((x) => x.title === c.title).length > 1;
  return short(c.title) + (dup ? ` (${c.chatId.slice(-4)})` : "") + (c.style ? " 🎨" : "");
}

type Info = { ok: true; title: string; type: string; members: number; status: string; canPost: boolean } | { ok: false; error: string };

async function groupInfo(c: ChatRow): Promise<Info> {
  try {
    const [chat, members, me] = await Promise.all([
      tg.getChat(c.chatId),
      tg.getChatMemberCount(c.chatId),
      tg.getMe().then((b) => tg.getChatMember(c.chatId, b.id)),
    ]);
    const canPost = !(me.status === "left" || me.status === "kicked" || (me.status === "restricted" && me.can_send_messages === false));
    if (chat.title && chat.title !== c.title) await repo().chats.setTitle(c.chatId, chat.title);
    return { ok: true, title: chat.title || c.chatId, type: chat.type, members, status: me.status, canPost };
  } catch (e) {
    if (e instanceof ChatMigrated) {
      await migrateChat(c.chatId, e.newChatId);
      return { ok: false, error: "group was upgraded to a supergroup (list updated, check again)" };
    }
    if (e instanceof TelegramError) return { ok: false, error: e.message };
    throw e;
  }
}

/** Posts one message per group (SEND_DELAY apart) and returns the report. */
async function deliver(variants: Record<string, string>, titles: Record<string, string>): Promise<string> {
  let ok = 0;
  const failed: string[] = [];
  const entries = Object.entries(variants);
  for (const [i, [chatId, text]] of entries.entries()) {
    const title = titles[chatId] ?? chatId;
    try {
      try {
        await tg.sendMessage(chatId, text);
      } catch (e) {
        if (!(e instanceof RetryAfter)) throw e;
        await sleep((e.retryAfter + 1) * 1000);
        await tg.sendMessage(chatId, text);
      }
      ok++;
    } catch (e) {
      if (e instanceof ChatMigrated) {
        await migrateChat(chatId, e.newChatId);
        try {
          await tg.sendMessage(e.newChatId, text);
          ok++;
        } catch (e2) {
          failed.push(`${title}: ${e2 instanceof Error ? e2.message : e2}`);
        }
      } else if (e instanceof TelegramError) {
        failed.push(`${title}: ${e.message}`);
        if (e instanceof Forbidden) await repo().chats.remove(chatId);
      } else throw e;
    }
    if (i < entries.length - 1) await sleep(sendDelayMs());
  }
  let report = `Sent to ${ok}/${entries.length} groups.`;
  if (failed.length) report += "\nFailed:\n" + failed.map((f) => `- ${f}`).join("\n");
  return report;
}

// ------------------------------------------------------------------ views
function draftView(chats: ChatRow[], draft: OwnerDraft, note = ""): [string, Keyboard] {
  const sel = new Set(draft.selected);
  const rows = chats.map((c) => [B(`${sel.has(c.chatId) ? "✅" : "⬜"} ${label(chats, c)}`, `t:${c.chatId}`)]);
  rows.push([B("Select all", "all"), B("Clear", "none")]);
  rows.push([B(`Rewrite: ${draft.rewrite ? "ON" : "OFF (send as typed)"}`, "rw")]);
  rows.push([B("👁 Preview", "pv"), B(`🚀 Send (${sel.size})`, "go")]);
  rows.push([B("✖ Cancel", "x")]);
  const text =
    (note ? `${note}\n\n` : "") +
    `Your message:\n\n${draft.text}\n\nChoose the groups to send to (${sel.size}/${chats.length} selected). 🎨 = group has its own style.`;
  return [text.slice(0, 4000), markup(rows)];
}

function groupsView(chats: ChatRow[]): [string, Keyboard | undefined] {
  if (!chats.length) return ["No groups yet. Add me to a group first.", undefined];
  return [`${chats.length} groups. Tap one to manage it.`, markup(chats.map((c) => [B(label(chats, c), `g:${c.chatId}`)]))];
}

async function detailView(c: ChatRow): Promise<[string, Keyboard | undefined]> {
  const info = await groupInfo(c);
  const fresh = await repo().chats.get(c.chatId);
  if (!fresh || fresh.kind !== "owner") return groupsView(await repo().chats.list("owner"));
  const lines = [`📌 ${fresh.title}`, `ID: ${fresh.chatId}`];
  if (info.ok) lines.push(`Type: ${info.type}`, `Members: ${info.members}`, `Bot status: ${info.status}`, `Can post: ${info.canPost ? "yes" : "NO"}`);
  else lines.push(`⚠️ Problem: ${info.error}`);
  lines.push(`Style: ${fresh.style || "random from the style pool"}`);
  const id = fresh.chatId;
  return [
    lines.join("\n"),
    markup([
      [B("🎨 Set style", `gs:${id}`), B("Clear style", `gc:${id}`)],
      [B("📝 Send a custom message here", `gm:${id}`)],
      [B("🚪 Leave group", `gl:${id}`), B("🗑 Remove from list", `gr:${id}`)],
      [B("◀ Back", "gb")],
    ]),
  ];
}

// ------------------------------------------------------------------ commands
export const ownerCommands: Record<string, (msg: TgMessage) => Promise<void>> = {
  async groups(msg) {
    const [text, kb] = groupsView(await repo().chats.list("owner"));
    await reply(msg, text, kb);
  },
  async check(msg) {
    const chats = await repo().chats.list("owner");
    if (!chats.length) return void (await reply(msg, "No groups yet."));
    await reply(msg, `Checking ${chats.length} groups...`);
    const lines: string[] = [];
    for (const c of chats) {
      const info = await groupInfo(c);
      if (!info.ok) lines.push(`❌ ${c.title}: ${info.error}`);
      else if (!info.canPost) lines.push(`⚠️ ${c.title}: ${info.members} members, bot can't post (${info.status})`);
      else lines.push(`✅ ${c.title}: ${info.members} members, bot is ${info.status}`);
      await sleep(300);
    }
    const text = lines.join("\n");
    for (let i = 0; i < text.length; i += 3900) await reply(msg, text.slice(i, i + 3900));
    if (lines.some((l) => l.startsWith("❌"))) await reply(msg, "Tap a ❌ group in /groups to remove it from the list or look at the problem.");
  },
  async status(msg) {
    const [owners, pending, styles] = await Promise.all([repo().chats.list("owner"), repo().chats.list("pending"), repo().config.styles()]);
    await reply(
      msg,
      `Groups: ${owners.length}\n` +
        `Groups with their own style: ${owners.filter((c) => c.style).length}\n` +
        `Style pool: ${styles.length} styles\n` +
        `Rewrite model: ${rewriteModel()}\n\n` +
        `Waiting to be linked: ${pending.length}\n` +
        `Partner channels: see Admin → Messages → Channels and bots on the site`
    );
  },
  async styles(msg) {
    const s = await repo().config.styles();
    await reply(msg, "Style pool:\n" + s.map((x, i) => `${i + 1}. ${x}`).join("\n"));
  },
  async setstyles(msg) {
    const text = msg.text ?? "";
    const sp = text.indexOf(" ");
    const styles = (sp >= 0 ? text.slice(sp + 1) : "")
      .split("|")
      .map((s) => s.trim().slice(0, 300))
      .filter(Boolean);
    if (!styles.length) return void (await reply(msg, "Usage: /setstyles Hinglish casual | Gen Z slang | Formal English"));
    await repo().config.setStyles(styles);
    await reply(msg, `Saved ${styles.length} styles.`);
  },
  async resetstyles(msg) {
    await repo().config.setStyles([...DEFAULT_STYLES]);
    await reply(msg, "Styles reset to defaults.");
  },
  async cancel(msg) {
    await Promise.all([repo().config.setDraft(null), repo().config.setAwaiting(null)]);
    await reply(msg, "Cancelled.");
  },
};

export async function ownerHelp(msg: TgMessage): Promise<void> {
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

/** A plain text message from the owner: the answer to "send me X", or a new broadcast draft. */
export async function ownerMessage(msg: TgMessage): Promise<void> {
  const text = msg.text ?? "";
  const awaiting = await repo().config.takeAwaiting();
  if (awaiting) {
    const c = await repo().chats.get(awaiting.chatId);
    if (!c || c.kind !== "owner") return void (await reply(msg, "That group is no longer in the list."));
    if (awaiting.kind === "style") {
      await repo().chats.setStyle(c.chatId, text.trim().slice(0, 300));
      await reply(msg, `Style saved for ${c.title}.`, markup([[B("◀ Back to group", `g:${c.chatId}`)]]));
    } else {
      await reply(msg, await deliver({ [c.chatId]: text }, { [c.chatId]: c.title }));
    }
    return;
  }
  const chats = await repo().chats.list("owner");
  if (!chats.length) return void (await reply(msg, "I'm not in any groups yet. Add me to a group first."));
  const draft: OwnerDraft = { text, selected: chats.map((c) => c.chatId), rewrite: true, variants: null, failed: false };
  await repo().config.setDraft(draft);
  const [view, kb] = draftView(chats, draft);
  await reply(msg, view, kb);
}

const DRAFT_ACTIONS = new Set(["t", "all", "none", "rw", "pv", "go", "back", "x"]);

export async function ownerCallback(q: TgCallbackQuery): Promise<void> {
  const raw = q.data ?? "";
  const i = raw.indexOf(":");
  const action = i >= 0 ? raw.slice(0, i) : raw;
  const arg = i >= 0 ? raw.slice(i + 1) : "";
  const chats = await repo().chats.list("owner");
  const titles = Object.fromEntries(chats.map((c) => [c.chatId, c.title]));

  // ---------------- broadcast draft
  if (DRAFT_ACTIONS.has(action)) {
    if (action === "x") {
      await repo().config.setDraft(null);
      return edit(q, "Cancelled.");
    }
    const draft = await repo().config.draft();
    if (!draft) return edit(q, "This draft expired. Send your message again.");
    const ids = new Set(chats.map((c) => c.chatId));
    draft.selected = draft.selected.filter((c) => ids.has(c));
    let note = "";
    const change = (fn: () => void) => {
      fn();
      draft.variants = null;
    };
    if (action === "t" && ids.has(arg)) change(() => (draft.selected = draft.selected.includes(arg) ? draft.selected.filter((c) => c !== arg) : [...draft.selected, arg]));
    else if (action === "all") change(() => (draft.selected = [...ids]));
    else if (action === "none") change(() => (draft.selected = []));
    else if (action === "rw") change(() => (draft.rewrite = !draft.rewrite));
    else if (action === "pv" || action === "go") {
      const picked = chats.filter((c) => draft.selected.includes(c.chatId));
      if (!picked.length) note = "⚠️ Select at least one group first.";
      else {
        if (action === "pv" || !draft.variants) {
          await edit(q, `Rewriting for ${picked.length} groups...`);
          const r = draft.rewrite
            ? await buildVariants(draft.text, await repo().config.styles(), picked)
            : { variants: Object.fromEntries(picked.map((c) => [c.chatId, draft.text])), failed: false };
          draft.variants = r.variants;
          draft.failed = r.failed;
        }
        const warn = draft.failed ? "⚠️ The rewrite failed, so your original text is used. Check the logs.\n\n" : "";
        if (action === "pv") {
          await repo().config.setDraft(draft);
          const body = Object.entries(draft.variants!)
            .map(([c, t]) => `[${titles[c] ?? c}]\n${t}`)
            .join("\n\n");
          return edit(q, `${warn}${body}`, markup([[B("🚀 Send as previewed", "go"), B("◀ Back", "back")]]));
        }
        // Take the draft before sending: a second tap on "Send" finds nothing to send.
        if (!(await repo().config.takeDraft())) return edit(q, "This draft was already sent.");
        await edit(q, `${warn}Sending to ${Object.keys(draft.variants!).length} groups...`);
        return edit(q, `${warn}${await deliver(draft.variants!, titles)}`);
      }
    }
    await repo().config.setDraft(draft);
    const [view, kb] = draftView(chats, draft, note);
    return edit(q, view, kb);
  }

  // ---------------- group management
  if (action === "gb") {
    const [text, kb] = groupsView(chats);
    return edit(q, text, kb);
  }
  const c = chats.find((x) => x.chatId === arg);
  if (!c) {
    const [text, kb] = groupsView(chats);
    return edit(q, "That group is no longer in the list.\n\n" + text, kb);
  }
  switch (action) {
    case "g": {
      const [text, kb] = await detailView(c);
      return edit(q, text, kb);
    }
    case "gs":
      await repo().config.setAwaiting({ kind: "style", chatId: c.chatId });
      return edit(q, `Send the style for ${c.title} as your next message.\nExample: Hinglish like a Mumbai trader, short and punchy\n\n/cancel to abort.`);
    case "gc": {
      await repo().chats.setStyle(c.chatId, null);
      const [text, kb] = await detailView(c);
      return edit(q, text, kb);
    }
    case "gm":
      await repo().config.setAwaiting({ kind: "custom", chatId: c.chatId });
      return edit(q, `Send the exact message to post in ${c.title} as your next message. It is posted as typed, with no rewriting.\n\n/cancel to abort.`);
    case "gl":
      return edit(q, `Leave ${c.title}? The bot will be removed from that group.`, markup([[B("Yes, leave", `gly:${c.chatId}`), B("No", `g:${c.chatId}`)]]));
    case "gly": {
      let result = `Left ${c.title}.`;
      try {
        await tg.leaveChat(c.chatId);
      } catch (e) {
        if (!(e instanceof TelegramError)) throw e;
        result = `Could not leave ${c.title}: ${e.message}`;
      }
      await repo().chats.remove(c.chatId);
      const [text, kb] = groupsView(await repo().chats.list("owner"));
      return edit(q, `${result}\n\n${text}`, kb);
    }
    case "gr": {
      await repo().chats.remove(c.chatId);
      const [text, kb] = groupsView(await repo().chats.list("owner"));
      return edit(q, `Removed ${c.title} from the list (the bot did not leave it).\n\n${text}`, kb);
    }
  }
}
