import { Schema, type Model, type Types } from "mongoose";
import { defineModel } from "./define";

export const CONNECT_KINDS = ["primary", "extra", "team"] as const;
export type ConnectKind = (typeof CONNECT_KINDS)[number];

/**
 * A "Connect Telegram channel" session (30 min, single use). Created when the partner presses Connect;
 * the bot being added to a channel is matched to the open session (see lib/telegram/bot-events.ts).
 * The partner page polls it for the result.
 */
export interface IConnectToken {
  _id: Types.ObjectId;
  token: string;
  /** null for kind "team". */
  partnerId?: Types.ObjectId | null;
  /** kind team: the sub-admin who connects (null = the admin). */
  ownerAdminId?: Types.ObjectId | null;
  /** Telegram account that opened the bot with this token. Only channels this account adds the bot to are matched. */
  telegramUserId?: string | null;
  boundAt?: Date | null;
  /** primary = the landing-page channel (must match the partner's Telegram link) · extra = any other channel · team = a sub-admin's or the admin's own channel. */
  kind: ConnectKind;
  expiresAt: Date;
  usedAt?: Date | null;
  /** The group that consumed the token, so a retried group_connected webhook is answered the same way. */
  usedForChatId?: string | null;
  /** Channel that was connected through this session. */
  groupId?: Types.ObjectId | null;
  /** Last refusal for this session (e.g. a group, or not the landing-page channel), shown to the partner. */
  error?: string | null;
  errorMessage?: string | null;
  errorAt?: Date | null;
  /** Last time the site asked Telegram whether the bot was added (throttles polling). */
  lastCheckAt?: Date | null;
  /** Why the last check is still waiting (shown under the spinner): code + human message. */
  checkCode?: string | null;
  checkMessage?: string | null;
  createdAt: Date;
}

const connectTokenSchema = new Schema<IConnectToken>(
  {
    token: { type: String, required: true },
    partnerId: { type: Schema.Types.ObjectId, ref: "Partner", default: null, index: true },
    ownerAdminId: { type: Schema.Types.ObjectId, ref: "AdminUser", default: null },
    telegramUserId: { type: String, default: null },
    boundAt: { type: Date, default: null },
    kind: { type: String, enum: CONNECT_KINDS, default: "primary" },
    expiresAt: { type: Date, required: true },
    usedAt: { type: Date, default: null },
    usedForChatId: { type: String, default: null },
    groupId: { type: Schema.Types.ObjectId, ref: "TelegramGroup", default: null },
    error: { type: String, default: null },
    errorMessage: { type: String, default: null },
    errorAt: { type: Date, default: null },
    lastCheckAt: { type: Date, default: null },
    checkCode: { type: String, default: null },
    checkMessage: { type: String, default: null },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

connectTokenSchema.index({ token: 1 }, { unique: true });
// Mongo deletes tokens a day after they expire: long enough to answer webhook retries.
connectTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 24 * 3600 });

export const ConnectToken: Model<IConnectToken> =
  defineModel<IConnectToken>("ConnectToken", connectTokenSchema);
