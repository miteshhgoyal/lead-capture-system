import { Schema, type Model, type Types } from "mongoose";
import { defineModel } from "./define";

export const BROADCAST_SCOPES = ["all", "primary"] as const;
export type BroadcastScope = (typeof BROADCAST_SCOPES)[number];

/** One message written by the company. Fans out to one Delivery per connected channel. */
export interface IBroadcast {
  _id: Types.ObjectId;
  text: string;
  createdBy: string;
  deliveryCount: number;
  /** Post automatically right after the AI rewrite (no partner approval). */
  autoSend: boolean;
  /** all = every connected channel · primary = only each partner's landing-page channel. */
  scope: BroadcastScope;
  createdAt: Date;
  updatedAt: Date;
}

const broadcastSchema = new Schema<IBroadcast>(
  {
    text: { type: String, required: true },
    createdBy: { type: String, required: true },
    deliveryCount: { type: Number, default: 0 },
    autoSend: { type: Boolean, default: false },
    scope: { type: String, enum: BROADCAST_SCOPES, default: "all" },
  },
  { timestamps: true }
);

broadcastSchema.index({ createdAt: -1 });

export const Broadcast: Model<IBroadcast> =
  defineModel<IBroadcast>("Broadcast", broadcastSchema);
