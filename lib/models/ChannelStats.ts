import { Schema, type Model, type Types } from "mongoose";
import { defineModel } from "./define";

const oid = Schema.Types.ObjectId;
/** Everything Telegram did not tell us stays null and is shown as "not available". */
const num = { type: Number, default: null };

/** A Telegram user session that is admin in the channels. Needed for views and channel stats. */
export interface ITelegramSession {
  _id: Types.ObjectId;
  ownerAdminId?: Types.ObjectId | null;
  telegramUserId?: string | null;
  username?: string | null;
  name?: string | null;
  /** Last digits only. */
  phoneHint: string;
  /** Encrypted. During sign-in it holds the half-open session. */
  sessionEnc: string;
  /** Sign-in in progress: encrypted phone + code hash. Dropped once signed in. */
  pendingEnc?: string | null;
  status: "code" | "password" | "active" | "expired";
  attempts: number;
  expiresAt?: Date | null;
  lastSyncAt?: Date | null;
  lastError?: string | null;
  /** Held while IB onboarding creates channels or sends messages with this account. */
  onboardingLockUntil?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}
const sessionSchema = new Schema<ITelegramSession>(
  {
    ownerAdminId: { type: oid, ref: "AdminUser", default: null },
    telegramUserId: { type: String, default: null },
    username: { type: String, default: null },
    name: { type: String, default: null },
    phoneHint: { type: String, default: "" },
    sessionEnc: { type: String, required: true, select: false },
    pendingEnc: { type: String, default: null, select: false },
    status: { type: String, enum: ["code", "password", "active", "expired"], required: true },
    attempts: { type: Number, default: 0 },
    /** Only set on unfinished sign-ins: MongoDB removes them. */
    expiresAt: { type: Date, default: null },
    lastSyncAt: { type: Date, default: null },
    lastError: { type: String, default: null },
    onboardingLockUntil: { type: Date, default: null },
  },
  { timestamps: true }
);
sessionSchema.index({ ownerAdminId: 1, status: 1 });
sessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
export const TelegramSession: Model<ITelegramSession> = defineModel<ITelegramSession>("TelegramSession", sessionSchema);

/** One row per channel per day (day in the app timezone). The last snapshot of the day wins. */
export interface IChannelDay {
  _id: Types.ObjectId;
  channelId: Types.ObjectId;
  day: string;
  followers: number | null;
  /** From Telegram's channel statistics (user session). Bot-tracked joins live in ChannelMember. */
  joins: number | null;
  leaves: number | null;
  /** Totals over the posts we track, at snapshot time. */
  views: number | null;
  forwards: number | null;
  reactions: number | null;
  posts: number | null;
  at: Date;
}
const daySchema = new Schema<IChannelDay>(
  {
    channelId: { type: oid, ref: "TelegramGroup", required: true },
    day: { type: String, required: true },
    followers: num,
    joins: num,
    leaves: num,
    views: num,
    forwards: num,
    reactions: num,
    posts: num,
    at: { type: Date, default: () => new Date() },
  },
  { versionKey: false }
);
daySchema.index({ channelId: 1, day: 1 }, { unique: true });
export const ChannelDay: Model<IChannelDay> = defineModel<IChannelDay>("ChannelDay", daySchema);

export interface IChannelPost {
  _id: Types.ObjectId;
  channelId: Types.ObjectId;
  messageId: number;
  postedAt: Date;
  text: string;
  views: number | null;
  forwards: number | null;
  reactions: number | null;
  /** [{ emoji, count }] */
  reactionList: { emoji: string; count: number }[];
  syncedAt: Date | null;
}
const postSchema = new Schema<IChannelPost>(
  {
    channelId: { type: oid, ref: "TelegramGroup", required: true },
    messageId: { type: Number, required: true },
    postedAt: { type: Date, required: true },
    text: { type: String, default: "" },
    views: num,
    forwards: num,
    reactions: num,
    reactionList: { type: [{ emoji: String, count: Number, _id: false }], default: [] },
    syncedAt: { type: Date, default: null },
  },
  { versionKey: false }
);
postSchema.index({ channelId: 1, messageId: 1 }, { unique: true });
postSchema.index({ channelId: 1, postedAt: -1 });
export const ChannelPost: Model<IChannelPost> = defineModel<IChannelPost>("ChannelPost", postSchema);

export interface IPostDay {
  _id: Types.ObjectId;
  channelId: Types.ObjectId;
  messageId: number;
  day: string;
  views: number | null;
  forwards: number | null;
  reactions: number | null;
}
const postDaySchema = new Schema<IPostDay>(
  { channelId: { type: oid, required: true }, messageId: { type: Number, required: true }, day: { type: String, required: true }, views: num, forwards: num, reactions: num },
  { versionKey: false }
);
postDaySchema.index({ channelId: 1, messageId: 1, day: 1 }, { unique: true });
export const PostDay: Model<IPostDay> = defineModel<IPostDay>("PostDay", postDaySchema);

/** One stay in a channel, as a bot saw it: joined, and maybe left. */
export interface IChannelMember {
  _id: Types.ObjectId;
  channelId: Types.ObjectId;
  telegramUserId: string;
  /** null: they were in the channel before we started tracking. */
  joinedAt: Date | null;
  leftAt: Date | null;
  linkId?: Types.ObjectId | null;
}
const memberSchema = new Schema<IChannelMember>(
  {
    channelId: { type: oid, ref: "TelegramGroup", required: true },
    telegramUserId: { type: String, required: true },
    joinedAt: { type: Date, default: null },
    leftAt: { type: Date, default: null },
    linkId: { type: oid, default: null },
  },
  { versionKey: false }
);
memberSchema.index({ channelId: 1, telegramUserId: 1, joinedAt: 1 }, { unique: true });
memberSchema.index({ channelId: 1, joinedAt: 1 });
memberSchema.index({ channelId: 1, leftAt: 1 });
memberSchema.index({ linkId: 1, joinedAt: 1 });
export const ChannelMember: Model<IChannelMember> = defineModel<IChannelMember>("ChannelMember", memberSchema);
