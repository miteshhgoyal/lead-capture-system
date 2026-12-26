import { Schema, type Model, type Types } from "mongoose";
import { defineModel } from "./define";
import type { MediaKind } from "./MediaFile";

export const BROADCAST_SCOPES = ["all", "primary"] as const;
export type BroadcastScope = (typeof BROADCAST_SCOPES)[number];

/** One message written by the company. Fans out to one Delivery per connected channel. */
export interface IBroadcast {
  _id: Types.ObjectId;
  /** Empty when only photos or videos were sent. */
  text: string;
  /** Photos and videos, in order. The files expire (see MediaFile), the kinds stay. */
  media: { fileId: string; kind: MediaKind }[];
  createdBy: string;
  deliveryCount: number;
  /** Post automatically right after the AI rewrite (no partner approval). */
  autoSend: boolean;
  /** all = every connected channel · primary = only each partner's landing-page channel. */
  scope: BroadcastScope;
  /** A broker promo: every channel gets its own Bynix link. */
  promo?: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const broadcastSchema = new Schema<IBroadcast>(
  {
    text: { type: String, default: "" },
    media: { type: [{ _id: false, fileId: { type: String, required: true }, kind: { type: String, required: true } }], default: [] },
    createdBy: { type: String, required: true },
    deliveryCount: { type: Number, default: 0 },
    autoSend: { type: Boolean, default: false },
    scope: { type: String, enum: BROADCAST_SCOPES, default: "all" },
    promo: { type: Boolean, default: false },
  },
  { timestamps: true }
);

broadcastSchema.index({ createdAt: -1 });

export const Broadcast: Model<IBroadcast> =
  defineModel<IBroadcast>("Broadcast", broadcastSchema);
