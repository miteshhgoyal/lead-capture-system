import { Schema, type Model, type Types } from "mongoose";
import { defineModel } from "./define";

/** Inbound lead webhook for a partner who sends leads from their own form/tool instead of our page link. */
export interface ILeadWebhook {
  _id: Types.ObjectId;
  tag: string; // Name every lead is marked under, e.g. "Rahul Singh"
  partnerId?: Types.ObjectId | null;
  secret: string;
  isActive: boolean;
  lastLeadAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const leadWebhookSchema = new Schema<ILeadWebhook>(
  {
    tag: { type: String, required: true, trim: true },
    partnerId: { type: Schema.Types.ObjectId, ref: "Partner", default: null },
    secret: { type: String, required: true, select: true },
    isActive: { type: Boolean, default: true },
    lastLeadAt: { type: Date, default: null },
  },
  { timestamps: true }
);

export const LeadWebhook: Model<ILeadWebhook> = defineModel<ILeadWebhook>("LeadWebhook", leadWebhookSchema);
