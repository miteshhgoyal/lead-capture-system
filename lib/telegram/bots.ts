/**
 * Sub-admins' own bots. Tokens are encrypted in the database and only decrypted here, on the server.
 * botKey: "platform" = the company bot (BOT_TOKEN), otherwise a ManagedBot id.
 */
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { isValidObjectId, type Types } from "mongoose";
import { botToken, siteUrl } from "@/bot/config";
import { ALLOWED_UPDATES, BadRequest, callAs, Forbidden, getMe, NetworkError, TelegramError, type TgChatMemberUpdated, type TgUpdate } from "@/bot/telegram";
import { dbConnect } from "@/lib/db";
import { fail, json } from "@/lib/http";
import { ManagedBot, type IManagedBot } from "@/lib/models/Messaging";
import { TelegramGroup, type ITelegramGroup } from "@/lib/models/TelegramGroup";
import { ENCRYPTION_MISSING, encryptionReady, seal, unseal } from "@/lib/secret-box";
import { assignedPartner, claimChannel } from "./attach";
import { recordUpdate } from "./events";

export const PLATFORM = "platform";

/** Token for a bot key, or null when the bot is gone. Server only. */
async function tokenFor(botKey: string): Promise<string | null> {
  if (botKey === PLATFORM) return botToken() || null;
  if (!isValidObjectId(botKey)) return null;
  await dbConnect();
  const b = await ManagedBot.findOne({ _id: botKey, active: true }).select("+tokenEnc").lean();
  return b ? unseal(b.tokenEnc) : null;
}
export async function callBot<T>(botKey: string, method: string, params: Record<string, unknown> | FormData = {}, timeoutMs?: number): Promise<T> {
  const token = await tokenFor(botKey);
  if (!token) throw new TelegramError("bot_not_configured", 401);
  return callAs<T>(token, method, params, timeoutMs);
}

export async function botUsernameFor(botKey: string): Promise<string | null> {
  if (botKey === PLATFORM) return botToken() ? ((await getMe().catch(() => null))?.username ?? null) : null;
  if (!isValidObjectId(botKey)) return null;
  await dbConnect();
  return (await ManagedBot.findOne({ _id: botKey, active: true }).select("username").lean())?.username ?? null;
}

/** The one bot of a channel. */
export const botKeyOf = (g: Pick<ITelegramGroup, "platformBot" | "managedBotId">): string | null =>
  g.platformBot !== false && botToken() ? PLATFORM : g.managedBotId ? String(g.managedBotId) : null;

/**
 * Channels stored before the one-bot rule could name two bots. The company bot stays, history and numbers are
 * untouched. Safe to run on every start.
 */
export async function migrateChannelBots(): Promise<number> {
  if (!botToken()) return 0;
  await dbConnect();
  const r = await TelegramGroup.updateMany({ managedBotId: { $ne: null }, platformBot: { $ne: false } }, { $set: { managedBotId: null } }, { timestamps: false });
  if (r.modifiedCount) console.info(`[bots] ${r.modifiedCount} channels now use the company bot only`);
  return r.modifiedCount;
}

export async function leaveAs(botKey: string, chatId: string): Promise<void> {
  try {
    await callBot(botKey, "leaveChat", { chat_id: chatId });
  } catch (e) {
    if (!(e instanceof Forbidden || e instanceof BadRequest || (e instanceof TelegramError && e.code === 401))) throw e;
  }
}

async function setHook(id: string, token: string, secret: string): Promise<{ ok: boolean; error: string | null }> {
  const url = `${siteUrl()}/bot/hook/${id}`;
  if (!/^https:\/\//.test(url)) return { ok: false, error: "The site needs a public https address before Telegram can reach this bot." };
  try {
    await callAs(token, "setWebhook", { url, secret_token: secret, allowed_updates: ALLOWED_UPDATES, max_connections: 20 }, 15_000);
    return { ok: true, error: null };
  } catch (e) {
    return { ok: false, error: `Telegram did not accept the connection: ${e instanceof Error ? e.message : "unknown error"}` };
  }
}

export type ConnectBotResult = { ok: true; id: string; username: string; warning: string | null } | { ok: false; status: number; error: string };

export async function connectBot(tokenIn: string, ownerAdminId: Types.ObjectId | null, createdBy: string): Promise<ConnectBotResult> {
  if (!encryptionReady()) return { ok: false, status: 503, error: ENCRYPTION_MISSING };
  const token = tokenIn.trim();
  if (!/^\d{5,20}:[A-Za-z0-9_-]{30,80}$/.test(token)) return { ok: false, status: 400, error: "That does not look like a bot token. Copy the whole token from @BotFather." };
  if (botToken().split(":")[0] === token.split(":")[0]) return { ok: false, status: 409, error: "This is the company bot. Create your own bot with @BotFather." };

  let me: { id: number; username: string; first_name?: string };
  try {
    me = await callAs(token, "getMe", {}, 15_000);
  } catch (e) {
    if (e instanceof NetworkError) return { ok: false, status: 502, error: "Telegram can't be reached right now. Please try again." };
    return { ok: false, status: 400, error: "Telegram rejected this token. Copy it again from @BotFather." };
  }
  await dbConnect();
  const existing = await ManagedBot.findOne({ botUserId: String(me.id) }).select("_id ownerAdminId active").lean();
  if (existing?.active && String(existing.ownerAdminId ?? "") !== String(ownerAdminId ?? "")) {
    return { ok: false, status: 409, error: "This bot is already connected to another account." };
  }
  const secret = randomBytes(24).toString("hex");
  const fields = { ownerAdminId, username: me.username, name: me.first_name ?? "", tokenEnc: seal(token), webhookSecret: secret, active: true, lastError: null, createdBy };
  const doc = await ManagedBot.findOneAndUpdate({ botUserId: String(me.id) }, { $set: fields }, { upsert: true, returnDocument: "after" }).lean();
  const id = String(doc!._id);
  const hook = await setHook(id, token, secret);
  await ManagedBot.updateOne({ _id: id }, { $set: { webhookOk: hook.ok, lastError: hook.error } });
  return { ok: true, id, username: me.username, warning: hook.error };
}

/** Sets the webhook again (after the site address changed, or when it failed the first time). */
export async function reconnectBot(id: string): Promise<{ ok: boolean; error: string | null }> {
  await dbConnect();
  const b = await ManagedBot.findOne({ _id: id, active: true }).select("+tokenEnc +webhookSecret").lean();
  if (!b) return { ok: false, error: "Bot not found" };
  const hook = await setHook(id, unseal(b.tokenEnc), b.webhookSecret);
  await ManagedBot.updateOne({ _id: id }, { $set: { webhookOk: hook.ok, lastError: hook.error } });
  return hook;
}

export async function disconnectBot(id: string): Promise<void> {
  await dbConnect();
  const b = await ManagedBot.findOne({ _id: id, active: true }).select("+tokenEnc").lean();
  if (!b) return;
  await callAs(unseal(b.tokenEnc), "deleteWebhook", {}, 10_000).catch(() => undefined);
  // The token is forgotten; the row stays so its subscribers and history keep their meaning.
  await ManagedBot.updateOne({ _id: id }, { $set: { active: false, webhookOk: false, tokenEnc: "removed" } });
  await dropBotFromChannels(b);
}

async function dropBotFromChannels(b: Pick<IManagedBot, "_id">, chatId?: string, reason = "bot_disconnected"): Promise<void> {
  await TelegramGroup.updateMany(
    { managedBotId: b._id, platformBot: false, active: true, ...(chatId ? { chatId } : {}) },
    { $set: { active: false, disconnectedAt: new Date(), disconnectReason: reason, joinsTrackedSince: null } }
  );
}

/** The bot was made admin of a channel: it belongs to the bot's owner, unless it is already connected. */
async function onBotInChannel(bot: IManagedBot, ev: TgChatMemberUpdated): Promise<void> {
  const chatId = String(ev.chat.id);
  const m = ev.new_chat_member;
  if (!(m.status === "administrator" && m.can_post_messages === true)) return dropBotFromChannels(bot, chatId, "removed_from_group");

  const title = ev.chat.title ?? chatId;
  const username = ev.chat.username?.toLowerCase() ?? null;
  const known = await TelegramGroup.findOne({ chatId }).lean();
  if (known?.active && known.platformBot === false && String(known.managedBotId) === String(bot._id)) {
    await TelegramGroup.updateOne({ _id: known._id }, { $set: { title, username } });
    return;
  }
  const owner = bot.ownerAdminId ?? null;
  const partnerId = await assignedPartner(known, owner);
  const saved = known?.active
    ? null
    : await claimChannel(
        { chatId, chatType: "channel", title, username, addedBy: ev.from ? String(ev.from.id) : undefined, addedByName: ev.from?.username, via: "bot" },
        { partnerId, ownerAdminId: owner },
        { teamOwned: true, platformBot: false, managedBotId: bot._id, isPrimary: false, linkMatched: null }
      );
  // One bot per channel: this one does not stay next to the connected bot.
  if (!saved) await leaveAs(String(bot._id), chatId).catch(() => undefined);
  await ManagedBot.updateOne({ _id: bot._id }, { $set: { lastError: saved ? null : `${title} was not connected: it is already connected through another bot or account.` } });
}

export async function processManagedUpdate(bot: IManagedBot, u: TgUpdate): Promise<void> {
  try {
    const subscribed = await recordUpdate(String(bot._id), bot.ownerAdminId ?? null, u);
    if (subscribed) {
      await callBot(String(bot._id), "sendMessage", { chat_id: u.message!.chat.id, text: "You're in! Updates will arrive in this chat. Send /stop at any time to turn them off." });
    } else if (u.message?.chat.type === "private" && /^\/stop\b/i.test(u.message.text ?? "")) {
      await callBot(String(bot._id), "sendMessage", { chat_id: u.message.chat.id, text: "You won't get any more messages from this bot. Send /start to turn them on again." });
    } else if (u.my_chat_member?.chat.type === "channel") await onBotInChannel(bot, u.my_chat_member);
  } catch (e) {
    console.error(`[bots] update for bot ${bot._id} failed:`, e instanceof Error ? e.message : "error");
  }
}

const digest = (s: string) => createHash("sha256").update(s).digest();

export async function managedWebhook(req: Request, id: string, later: (fn: () => Promise<unknown>) => void): Promise<Response> {
  if (!isValidObjectId(id)) return fail(404, "not_found");
  await dbConnect();
  const bot = await ManagedBot.findOne({ _id: id, active: true }).select("+webhookSecret").lean();
  if (!bot || !timingSafeEqual(digest(req.headers.get("x-telegram-bot-api-secret-token") ?? ""), digest(bot.webhookSecret))) return fail(401, "unauthorized");
  const update = (await req.json().catch(() => null)) as TgUpdate | null;
  if (typeof update?.update_id !== "number") return fail(400, "bad_update");
  later(() => processManagedUpdate(bot, update));
  return json({ ok: true });
}
