import { Schema, type Model, type Types } from "mongoose";
import { defineModel } from "./define";

const oid = Schema.Types.ObjectId;

/** A bot a sub-admin (or the admin, ownerAdminId null) connected. The token is stored encrypted only. */
export interface IManagedBot {
  _id: Types.ObjectId;
  ownerAdminId?: Types.ObjectId | null;
  botUserId: string;
  username: string;
  name: string;
  tokenEnc: string;
  /** Random secret Telegram echoes on every webhook call. Never sent to the browser. */
  webhookSecret: string;
  webhookOk: boolean;
  active: boolean;
  lastError?: string | null;
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
}
const botSchema = new Schema<IManagedBot>(
  {
    ownerAdminId: { type: oid, ref: "AdminUser", default: null },
    botUserId: { type: String, required: true, unique: true },
    username: { type: String, required: true },
    name: { type: String, default: "" },
    tokenEnc: { type: String, required: true, select: false },
    webhookSecret: { type: String, required: true, select: false },
    webhookOk: { type: Boolean, default: false },
    active: { type: Boolean, default: true },
    lastError: { type: String, default: null },
    createdBy: { type: String, default: "" },
  },
  { timestamps: true }
);
botSchema.index({ ownerAdminId: 1, active: 1 });
export const ManagedBot: Model<IManagedBot> = defineModel<IManagedBot>("ManagedBot", botSchema);

/** Someone who pressed Start in one of our bots. Bots can message nobody else. */
export interface ITelegramSubscriber {
  _id: Types.ObjectId;
  /** "platform" (BOT_TOKEN) or a ManagedBot id. */
  botKey: string;
  telegramUserId: string;
  username?: string | null;
  firstName?: string | null;
  /** Partner whose link they came through. */
  partnerId?: Types.ObjectId | null;
  /** Used when there is no partner: the sub-admin who owns the bot (null = the admin). */
  ownerAdminId?: Types.ObjectId | null;
  linkId?: Types.ObjectId | null;
  status: "active" | "blocked";
  startedAt: Date;
  blockedAt?: Date | null;
}
const subscriberSchema = new Schema<ITelegramSubscriber>(
  {
    botKey: { type: String, required: true },
    telegramUserId: { type: String, required: true },
    username: { type: String, default: null },
    firstName: { type: String, default: null },
    partnerId: { type: oid, ref: "Partner", default: null },
    ownerAdminId: { type: oid, ref: "AdminUser", default: null },
    linkId: { type: oid, default: null },
    status: { type: String, enum: ["active", "blocked"], default: "active" },
    startedAt: { type: Date, default: () => new Date() },
    blockedAt: { type: Date, default: null },
  },
  { versionKey: false }
);
subscriberSchema.index({ botKey: 1, telegramUserId: 1 }, { unique: true });
subscriberSchema.index({ partnerId: 1, status: 1 });
subscriberSchema.index({ ownerAdminId: 1, status: 1 });
export const TelegramSubscriber: Model<ITelegramSubscriber> = defineModel<ITelegramSubscriber>("TelegramSubscriber", subscriberSchema);

export const MESSAGE_STATUSES = ["scheduled", "sending", "sent", "partial", "failed", "cancelled"] as const;
export type MessageStatus = (typeof MESSAGE_STATUSES)[number];

/** Who a message goes to. Groups: sub-admin ids, "admin" (the admin's own users), "self" (self-registered). */
export interface MessageAudience {
  groups: string[];
  /** Narrows the groups to these partners; empty = everyone in them. */
  partnerIds: string[];
  /** Direct messages to people who started a bot. */
  users: boolean;
  /** Posts in connected channels. */
  channels: boolean;
}

export interface ITelegramMessage {
  _id: Types.ObjectId;
  text: string;
  /** MediaFile ids, in order. */
  media: string[];
  audience: MessageAudience;
  /** Sub-admin who wrote it (null = the admin). Scope is checked again with this account when it is sent. */
  ownerAdminId?: Types.ObjectId | null;
  createdBy: string;
  status: MessageStatus;
  /** When it goes / went out. */
  scheduledAt: Date;
  startedAt?: Date | null;
  finishedAt?: Date | null;
  /** Recipient rows are written; a restart before that starts over. */
  prepared: boolean;
  lockedAt?: Date | null;
  /** Last time a worker spent time on it: senders take turns. */
  servedAt?: Date | null;
  counts: { total: number; sent: number; failed: number; blocked: number; unconfirmed: number };
  error?: string | null;
  /** Random id from the browser: a double click creates one message. */
  requestId: string;
  createdAt: Date;
  updatedAt: Date;
}
const messageSchema = new Schema<ITelegramMessage>(
  {
    text: { type: String, default: "" },
    media: { type: [String], default: [] },
    audience: { type: Schema.Types.Mixed, required: true },
    ownerAdminId: { type: oid, ref: "AdminUser", default: null },
    createdBy: { type: String, default: "" },
    status: { type: String, enum: MESSAGE_STATUSES, required: true },
    scheduledAt: { type: Date, required: true },
    startedAt: { type: Date, default: null },
    finishedAt: { type: Date, default: null },
    prepared: { type: Boolean, default: false },
    lockedAt: { type: Date, default: null },
    servedAt: { type: Date, default: null },
    counts: {
      type: {
        total: { type: Number, default: 0 },
        sent: { type: Number, default: 0 },
        failed: { type: Number, default: 0 },
        blocked: { type: Number, default: 0 },
        unconfirmed: { type: Number, default: 0 },
      },
      default: () => ({}),
      _id: false,
    },
    error: { type: String, default: null },
    requestId: { type: String, required: true, unique: true },
  },
  { timestamps: true }
);
messageSchema.index({ status: 1, scheduledAt: 1 });
messageSchema.index({ ownerAdminId: 1, scheduledAt: -1 });
messageSchema.index({ scheduledAt: -1 });
export const TelegramMessage: Model<ITelegramMessage> = defineModel<ITelegramMessage>("TelegramMessage", messageSchema);

export const RECIPIENT_STATUSES = ["queued", "sending", "sent", "failed", "blocked", "unconfirmed", "cancelled"] as const;
export type RecipientStatus = (typeof RECIPIENT_STATUSES)[number];

export interface IMessageRecipient {
  _id: Types.ObjectId;
  messageId: Types.ObjectId;
  /** "u:<telegram user>" or "c:<chat>": unique per message, so nobody gets it twice through two bots. */
  key: string;
  kind: "user" | "channel";
  chatId: string;
  name: string;
  botKey: string;
  partnerId?: Types.ObjectId | null;
  channelId?: Types.ObjectId | null;
  /** Group the recipient was in when it was sent. */
  ownerKey: string;
  status: RecipientStatus;
  attempts: number;
  nextAt: Date;
  lockedAt?: Date | null;
  sentAt?: Date | null;
  telegramMessageId?: number | null;
  error?: string | null;
}
const recipientSchema = new Schema<IMessageRecipient>(
  {
    messageId: { type: oid, ref: "TelegramMessage", required: true },
    key: { type: String, required: true },
    kind: { type: String, enum: ["user", "channel"], required: true },
    chatId: { type: String, required: true },
    name: { type: String, default: "" },
    botKey: { type: String, required: true },
    partnerId: { type: oid, default: null },
    channelId: { type: oid, default: null },
    ownerKey: { type: String, default: "" },
    status: { type: String, enum: RECIPIENT_STATUSES, default: "queued" },
    attempts: { type: Number, default: 0 },
    nextAt: { type: Date, default: () => new Date() },
    lockedAt: { type: Date, default: null },
    sentAt: { type: Date, default: null },
    telegramMessageId: { type: Number, default: null },
    error: { type: String, default: null },
  },
  { versionKey: false }
);
recipientSchema.index({ messageId: 1, key: 1 }, { unique: true });
recipientSchema.index({ messageId: 1, status: 1, nextAt: 1 });
recipientSchema.index({ partnerId: 1, sentAt: -1 });
recipientSchema.index({ channelId: 1, sentAt: -1 });
export const MessageRecipient: Model<IMessageRecipient> = defineModel<IMessageRecipient>("MessageRecipient", recipientSchema);

/** Next free sending slot of each bot, shared by every server process. */
export interface IBotPace {
  _id: string;
  next: Date;
  now: Date;
}
export const BotPace: Model<IBotPace> = defineModel<IBotPace>("BotPace", new Schema<IBotPace>({ _id: { type: String, required: true }, next: Date, now: Date }, { versionKey: false }));
