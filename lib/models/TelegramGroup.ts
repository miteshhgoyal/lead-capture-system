import { Schema, type Model, type Types } from "mongoose";
import { defineModel } from "./define";

export const TELEGRAM_CHAT_TYPES = ["channel", "group", "supergroup"] as const;
export type TelegramChatType = (typeof TELEGRAM_CHAT_TYPES)[number];

/**
 * A Telegram chat a partner connected through the bot. New connections are channels only
 * (records with chatType "group"/"supergroup" are legacy). The primary channel is the one
 * the partner's landing page links to; a partner can add more channels on top of it.
 */
export interface ITelegramGroup {
  _id: Types.ObjectId;
  /** Telegram chat id, always a string (supergroup ids exceed 2^53 safe-integer range in some clients). */
  chatId: string;
  title: string;
  chatType: TelegramChatType;
  /** Public @username of the channel (lowercase, no @), when it has one. */
  username?: string | null;
  /** The landing-page channel. At most one active primary per partner. */
  isPrimary: boolean;
  /** true: username matches the landing page link · false: it does not · null: could not check (private invite link). */
  linkMatched?: boolean | null;
  /** null: a sub-admin's own channel that is not assigned to a partner. */
  partnerId?: Types.ObjectId | null;
  /** Connected by a sub-admin or the admin (not by a partner), so they manage it. */
  teamOwned?: boolean;
  /** Sub-admin who connected it. A partner, when set, decides who may see the channel. */
  ownerAdminId?: Types.ObjectId | null;
  /**
   * A channel has exactly one bot: the company bot (platformBot true, managedBotId null)
   * or a sub-admin's own bot (platformBot false, managedBotId set).
   */
  platformBot?: boolean;
  managedBotId?: Types.ObjectId | null;
  /** Since when a bot reports joins and leaves. null = no join data at all. */
  joinsTrackedSince?: Date | null;
  statsSyncedAt?: Date | null;
  statsError?: string | null;
  /** bot = the bot service reported it (webhook) · site = the site saw the bot is admin there (Telegram API check). */
  connectedVia?: "bot" | "site";
  /** False after the bot was removed from the group or the partner disconnected it. */
  active: boolean;
  connectedByTelegramUserId?: string;
  connectedByTelegramUsername?: string;
  connectedAt: Date;
  disconnectedAt?: Date | null;
  disconnectReason?: string | null;
  /** Delivery stats, updated on every successful post. */
  sentCount: number;
  lastSentAt?: Date | null;
  lastSentText?: string | null;
  lastDeliveryId?: Types.ObjectId | null;
  createdAt: Date;
  updatedAt: Date;
}

const telegramGroupSchema = new Schema<ITelegramGroup>(
  {
    chatId: { type: String, required: true },
    title: { type: String, default: "", trim: true },
    chatType: { type: String, enum: TELEGRAM_CHAT_TYPES, default: "group" },
    username: { type: String, default: null, lowercase: true, trim: true },
    isPrimary: { type: Boolean, default: false },
    linkMatched: { type: Boolean, default: null },
    connectedVia: { type: String, enum: ["bot", "site"], default: "bot" },
    partnerId: { type: Schema.Types.ObjectId, ref: "Partner", default: null },
    ownerAdminId: { type: Schema.Types.ObjectId, ref: "AdminUser", default: null },
    teamOwned: { type: Boolean, default: false },
    platformBot: { type: Boolean, default: true },
    managedBotId: { type: Schema.Types.ObjectId, ref: "ManagedBot", default: null },
    joinsTrackedSince: { type: Date, default: null },
    statsSyncedAt: { type: Date, default: null },
    statsError: { type: String, default: null },
    active: { type: Boolean, default: true },
    connectedByTelegramUserId: { type: String },
    connectedByTelegramUsername: { type: String },
    connectedAt: { type: Date, default: () => new Date() },
    disconnectedAt: { type: Date, default: null },
    disconnectReason: { type: String, default: null },
    sentCount: { type: Number, default: 0 },
    lastSentAt: { type: Date, default: null },
    lastSentText: { type: String, default: null },
    lastDeliveryId: { type: Schema.Types.ObjectId, ref: "Delivery", default: null },
  },
  { timestamps: true }
);

telegramGroupSchema.index({ chatId: 1 }, { unique: true });
telegramGroupSchema.index({ partnerId: 1, active: 1 });
telegramGroupSchema.index({ active: 1 });
telegramGroupSchema.index({ ownerAdminId: 1, active: 1 });
telegramGroupSchema.index({ partnerId: 1, isPrimary: 1, active: 1 });

export const TelegramGroup: Model<ITelegramGroup> =
  defineModel<ITelegramGroup>("TelegramGroup", telegramGroupSchema);
