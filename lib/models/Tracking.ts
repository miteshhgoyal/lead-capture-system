import { Schema, type Model, type Types } from "mongoose";
import { defineModel } from "./define";

/**
 * page    partner landing page     bynix  Bynix account opening (resolved at click time)
 * invite  a channel's invite link  bot    "start the bot" deep link (makes the user reachable by message)
 */
export const TRACKING_KINDS = ["page", "bynix", "invite", "bot"] as const;
export type TrackingKind = (typeof TRACKING_KINDS)[number];

/** A short link (/go/<code>) that belongs to one partner, and optionally to one of their channels. */
export interface ITrackingLink {
  _id: Types.ObjectId;
  code: string;
  kind: TrackingKind;
  partnerId?: Types.ObjectId | null;
  channelId?: Types.ObjectId | null;
  /** Sub-admin a link without a partner belongs to (null = the admin). */
  ownerAdminId?: Types.ObjectId | null;
  /** kind bot: which bot ("platform" or a ManagedBot id). */
  botKey?: string | null;
  /** kind invite: the invite link Telegram made for us. Joins report it back. */
  inviteUrl?: string | null;
  /** When Telegram made it. */
  inviteAt?: Date | null;
  label: string;
  active: boolean;
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
}
const linkSchema = new Schema<ITrackingLink>(
  {
    code: { type: String, required: true, unique: true },
    kind: { type: String, enum: TRACKING_KINDS, required: true },
    partnerId: { type: Schema.Types.ObjectId, ref: "Partner", default: null },
    channelId: { type: Schema.Types.ObjectId, ref: "TelegramGroup", default: null },
    ownerAdminId: { type: Schema.Types.ObjectId, ref: "AdminUser", default: null },
    botKey: { type: String, default: null },
    inviteUrl: { type: String, default: null },
    inviteAt: { type: Date, default: null },
    label: { type: String, default: "", trim: true, maxlength: 80 },
    active: { type: Boolean, default: true },
    createdBy: { type: String, default: "" },
  },
  { timestamps: true }
);
// One link per partner + channel + kind (+ bot).
linkSchema.index({ partnerId: 1, channelId: 1, kind: 1, botKey: 1, ownerAdminId: 1 }, { unique: true });
linkSchema.index({ inviteUrl: 1 }, { partialFilterExpression: { inviteUrl: { $type: "string" } } });
linkSchema.index({ ownerAdminId: 1 });
export const TrackingLink: Model<ITrackingLink> = defineModel<ITrackingLink>("TrackingLink", linkSchema);

export interface ILinkClick {
  _id: Types.ObjectId;
  linkId?: Types.ObjectId | null;
  kind: TrackingKind;
  partnerId?: Types.ObjectId | null;
  channelId?: Types.ObjectId | null;
  ownerAdminId?: Types.ObjectId | null;
  /** kind bynix: whose Bynix link the visitor was sent to ("admin" or a sub-admin id). */
  linkOwner?: string | null;
  /** Keyed hash of IP + browser + day. No raw IP is stored. */
  visitor: string;
  via: "link" | "portal";
  at: Date;
}
const clickSchema = new Schema<ILinkClick>(
  {
    linkId: { type: Schema.Types.ObjectId, ref: "TrackingLink", default: null },
    kind: { type: String, enum: TRACKING_KINDS, required: true },
    partnerId: { type: Schema.Types.ObjectId, default: null },
    channelId: { type: Schema.Types.ObjectId, default: null },
    ownerAdminId: { type: Schema.Types.ObjectId, default: null },
    linkOwner: { type: String, default: null },
    visitor: { type: String, default: "" },
    via: { type: String, enum: ["link", "portal"], default: "link" },
    at: { type: Date, default: () => new Date() },
  },
  { versionKey: false }
);
clickSchema.index({ partnerId: 1, at: -1 });
clickSchema.index({ linkId: 1, at: -1 });
clickSchema.index({ linkOwner: 1, at: -1 });
clickSchema.index({ at: -1 });
export const LinkClick: Model<ILinkClick> = defineModel<ILinkClick>("LinkClick", clickSchema);

/** A Bynix account opened through one of our links: confirmed by the user in the portal. */
export interface IBynixSignup {
  _id: Types.ObjectId;
  /** "partner:<id>": the same account is never counted twice. */
  key: string;
  linkOwner: string;
  partnerId?: Types.ObjectId | null;
  channelId?: Types.ObjectId | null;
  at: Date;
}
const signupSchema = new Schema<IBynixSignup>(
  {
    key: { type: String, required: true, unique: true },
    linkOwner: { type: String, required: true },
    partnerId: { type: Schema.Types.ObjectId, default: null },
    channelId: { type: Schema.Types.ObjectId, default: null },
    at: { type: Date, default: () => new Date() },
  },
  { versionKey: false }
);
signupSchema.index({ linkOwner: 1, at: -1 });
signupSchema.index({ partnerId: 1, at: -1 });
export const BynixSignup: Model<IBynixSignup> = defineModel<IBynixSignup>("BynixSignup", signupSchema);
