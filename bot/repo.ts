/**
 * Bot storage. Everything the bot remembers, as small MongoDB collections with atomic updates
 * (safe with parallel webhook calls and several server instances):
 *
 *   bot_chats    the owner's own groups (kind "owner") and stranger-added groups waiting for a link ("pending")
 *   bot_config   one doc: the owner's style pool, current broadcast draft and "waiting for your next message" state
 *   bot_sends    request_id → posted message (idempotent CRM sends), expires after SEND_KEEP_DAYS
 *   bot_updates  processed Telegram update ids (Telegram may retry a webhook), expires after 2 days
 *
 * CRM-linked chats are NOT stored here: they are the CRM's TelegramGroup records (see crm.ts).
 * Tests swap in an in-memory repo with setRepo().
 */
import { Schema, type Model } from "mongoose";
import { dbConnect } from "@/lib/db";
import { defineModel } from "@/lib/models/define";
import { DEFAULT_STYLES, SEND_KEEP_DAYS } from "./config";

export type ChatKind = "owner" | "pending";
export interface ChatRow {
  chatId: string;
  title: string;
  kind: ChatKind;
  /** owner groups: their own rewrite style (else random from the pool) */
  style: string | null;
  /** pending groups: who added the bot */
  addedBy: number | null;
  addedAt: Date;
}
export interface OwnerDraft {
  text: string;
  selected: string[];
  rewrite: boolean;
  variants: Record<string, string> | null;
  failed: boolean;
}
export interface Awaiting {
  kind: "style" | "custom";
  chatId: string;
}
export type SendClaim =
  | { state: "claimed" }
  | { state: "sent"; messageId: number }
  | { state: "busy" }
  | { state: "reused" };

export interface Repo {
  chats: {
    list(kind: ChatKind): Promise<ChatRow[]>;
    get(chatId: string): Promise<ChatRow | null>;
    /** Adds the chat, or updates its title/kind when it exists. Returns the stored row. */
    put(row: Pick<ChatRow, "chatId" | "title" | "kind"> & Partial<Pick<ChatRow, "addedBy">>): Promise<ChatRow>;
    setTitle(chatId: string, title: string): Promise<void>;
    setStyle(chatId: string, style: string | null): Promise<void>;
    remove(chatId: string): Promise<ChatRow | null>;
    /** Group became a supergroup: keep the row under the new id. */
    move(oldId: string, newId: string): Promise<void>;
    /** Atomically takes one pending chat added before `before` (sweeper). */
    takeExpiredPending(before: Date): Promise<ChatRow | null>;
  };
  config: {
    styles(): Promise<string[]>;
    setStyles(styles: string[]): Promise<void>;
    draft(): Promise<OwnerDraft | null>;
    setDraft(d: OwnerDraft | null): Promise<void>;
    /** Reads and clears the draft in one step, so a double tap on "Send" posts once. */
    takeDraft(): Promise<OwnerDraft | null>;
    /** Reads and clears the "waiting for your next message" state in one step. */
    takeAwaiting(): Promise<Awaiting | null>;
    setAwaiting(a: Awaiting | null): Promise<void>;
  };
  sends: {
    /** Starts a send for request_id (or tells why not). A "sending" claim older than staleMs can be taken over. */
    claim(requestId: string, chatId: string, staleMs: number): Promise<SendClaim>;
    done(requestId: string, chatId: string, messageId: number): Promise<void>;
    /** The send failed without posting: forget it so a retry can post. */
    release(requestId: string): Promise<void>;
  };
  updates: {
    /** true the first time an update id is seen. */
    firstSeen(updateId: number): Promise<boolean>;
  };
}

// ------------------------------------------------------------------ MongoDB models
interface ChatDoc {
  _id: string;
  title: string;
  kind: ChatKind;
  style?: string | null;
  addedBy?: number | null;
  addedAt: Date;
}
interface ConfigDoc {
  _id: string;
  styles: string[];
  draft?: OwnerDraft | null;
  awaiting?: Awaiting | null;
}
interface SendDoc {
  _id: string;
  chatId: string;
  status: "sending" | "sent";
  messageId?: number | null;
  at: Date;
}
interface UpdateDoc {
  _id: number;
  at: Date;
}

const chatSchema = new Schema<ChatDoc>(
  {
    _id: { type: String, required: true },
    title: { type: String, default: "" },
    kind: { type: String, enum: ["owner", "pending"], required: true },
    style: { type: String, default: null, maxlength: 300 },
    addedBy: { type: Number, default: null },
    addedAt: { type: Date, default: Date.now },
  },
  { collection: "bot_chats", versionKey: false }
);
chatSchema.index({ kind: 1, addedAt: 1 });

const configSchema = new Schema<ConfigDoc>(
  {
    _id: { type: String, required: true },
    styles: { type: [String], default: undefined },
    draft: { type: Schema.Types.Mixed, default: null },
    awaiting: { type: Schema.Types.Mixed, default: null },
  },
  { collection: "bot_config", versionKey: false }
);

const sendSchema = new Schema<SendDoc>(
  {
    _id: { type: String, required: true },
    chatId: { type: String, required: true },
    status: { type: String, enum: ["sending", "sent"], required: true },
    messageId: { type: Number, default: null },
    at: { type: Date, default: Date.now },
  },
  { collection: "bot_sends", versionKey: false }
);
sendSchema.index({ at: 1 }, { expireAfterSeconds: SEND_KEEP_DAYS * 86400 });

const updateSchema = new Schema<UpdateDoc>(
  { _id: { type: Number, required: true }, at: { type: Date, default: Date.now } },
  { collection: "bot_updates", versionKey: false }
);
updateSchema.index({ at: 1 }, { expireAfterSeconds: 2 * 86400 });

const models = () => ({
  Chat: defineModel<ChatDoc>("BotChat", chatSchema) as Model<ChatDoc>,
  Config: defineModel<ConfigDoc>("BotConfig", configSchema) as Model<ConfigDoc>,
  Send: defineModel<SendDoc>("BotSend", sendSchema) as Model<SendDoc>,
  Update: defineModel<UpdateDoc>("BotUpdate", updateSchema) as Model<UpdateDoc>,
});
let cached: ReturnType<typeof models> | null = null;
async function m() {
  await dbConnect();
  return (cached ??= models());
}

const CONFIG_ID = "main";
const isDup = (e: unknown) => typeof e === "object" && e !== null && (e as { code?: number }).code === 11000;
const toRow = (d: ChatDoc): ChatRow => ({
  chatId: d._id,
  title: d.title ?? d._id,
  kind: d.kind,
  style: d.style ?? null,
  addedBy: d.addedBy ?? null,
  addedAt: d.addedAt ?? new Date(0),
});

export const mongoRepo: Repo = {
  chats: {
    async list(kind) {
      const { Chat } = await m();
      return (await Chat.find({ kind }).sort({ addedAt: 1 }).lean()).map(toRow);
    },
    async get(chatId) {
      const { Chat } = await m();
      const d = await Chat.findById(chatId).lean();
      return d ? toRow(d) : null;
    },
    async put(row) {
      const { Chat } = await m();
      const d = await Chat.findOneAndUpdate(
        { _id: row.chatId },
        { $set: { title: row.title, kind: row.kind }, $setOnInsert: { addedAt: new Date(), addedBy: row.addedBy ?? null, style: null } },
        { upsert: true, returnDocument: "after" }
      ).lean();
      return toRow(d!);
    },
    async setTitle(chatId, title) {
      const { Chat } = await m();
      await Chat.updateOne({ _id: chatId }, { $set: { title } });
    },
    async setStyle(chatId, style) {
      const { Chat } = await m();
      await Chat.updateOne({ _id: chatId }, { $set: { style } });
    },
    async remove(chatId) {
      const { Chat } = await m();
      const d = await Chat.findOneAndDelete({ _id: chatId }).lean();
      return d ? toRow(d) : null;
    },
    async move(oldId, newId) {
      const { Chat } = await m();
      const d = await Chat.findById(oldId).lean();
      if (!d) return;
      try {
        await Chat.create({ ...d, _id: newId });
      } catch (e) {
        if (!isDup(e)) throw e; // already stored under the new id
      }
      await Chat.deleteOne({ _id: oldId });
    },
    async takeExpiredPending(before) {
      const { Chat } = await m();
      const d = await Chat.findOneAndDelete({ kind: "pending", addedAt: { $lt: before } }, { sort: { addedAt: 1 } }).lean();
      return d ? toRow(d) : null;
    },
  },
  config: {
    async styles() {
      const { Config } = await m();
      const d = await Config.findById(CONFIG_ID).select("styles").lean();
      return d?.styles?.length ? d.styles : [...DEFAULT_STYLES];
    },
    async setStyles(styles) {
      const { Config } = await m();
      await Config.updateOne({ _id: CONFIG_ID }, { $set: { styles } }, { upsert: true });
    },
    async draft() {
      const { Config } = await m();
      return ((await Config.findById(CONFIG_ID).select("draft").lean())?.draft as OwnerDraft | null) ?? null;
    },
    async setDraft(draft) {
      const { Config } = await m();
      await Config.updateOne({ _id: CONFIG_ID }, { $set: { draft } }, { upsert: true });
    },
    async takeDraft() {
      const { Config } = await m();
      const d = await Config.findOneAndUpdate({ _id: CONFIG_ID, draft: { $ne: null } }, { $set: { draft: null } }, { returnDocument: "before" })
        .select("draft")
        .lean();
      return (d?.draft as OwnerDraft | null) ?? null;
    },
    async takeAwaiting() {
      const { Config } = await m();
      const d = await Config.findOneAndUpdate(
        { _id: CONFIG_ID, awaiting: { $ne: null } },
        { $set: { awaiting: null } },
        { returnDocument: "before" }
      )
        .select("awaiting")
        .lean();
      return (d?.awaiting as Awaiting | null) ?? null;
    },
    async setAwaiting(awaiting) {
      const { Config } = await m();
      await Config.updateOne({ _id: CONFIG_ID }, { $set: { awaiting } }, { upsert: true });
    },
  },
  sends: {
    async claim(requestId, chatId, staleMs) {
      const { Send } = await m();
      try {
        await Send.create({ _id: requestId, chatId, status: "sending", at: new Date() });
        return { state: "claimed" };
      } catch (e) {
        if (!isDup(e)) throw e;
      }
      const d = await Send.findById(requestId).lean();
      if (!d) return { state: "busy" };
      if (d.chatId !== chatId) return { state: "reused" };
      if (d.status === "sent") return { state: "sent", messageId: d.messageId ?? 0 };
      // a "sending" claim left behind by a crashed process can be taken over
      const took = await Send.updateOne({ _id: requestId, status: "sending", at: { $lt: new Date(Date.now() - staleMs) } }, { $set: { at: new Date() } });
      return took.modifiedCount ? { state: "claimed" } : { state: "busy" };
    },
    async done(requestId, chatId, messageId) {
      const { Send } = await m();
      await Send.updateOne({ _id: requestId }, { $set: { status: "sent", chatId, messageId, at: new Date() } });
    },
    async release(requestId) {
      const { Send } = await m();
      await Send.deleteOne({ _id: requestId, status: "sending" });
    },
  },
  updates: {
    async firstSeen(updateId) {
      const { Update } = await m();
      try {
        await Update.create({ _id: updateId, at: new Date() });
        return true;
      } catch (e) {
        if (isDup(e)) return false;
        throw e;
      }
    },
  },
};

let current: Repo = mongoRepo;
export const repo = (): Repo => current;
/** Tests: use another storage (null = MongoDB). */
export function setRepo(r: Repo | null): void {
  current = r ?? mongoRepo;
}
