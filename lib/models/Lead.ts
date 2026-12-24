import { Schema, type Model, type Types } from "mongoose";
import { defineModel } from "./define";

export interface ILead {
  _id: Types.ObjectId;
  name: string;
  phone: string; // E.164 normalized
  countryCode: string;
  email: string;
  age: number;
  profession: string;
  capital: string;
  country: string;
  /** Indian state / UT, or "Outside India". Empty on older leads. */
  state?: string;
  /** Beginner | Intermediate | Above intermediate. Empty on older leads. */
  experience?: string;

  // Partner tagging
  partnerId?: Types.ObjectId | null;
  partnerSlug: string;
  partnerName: string;
  source: "partner-page" | "direct" | "webhook";
  webhookId?: Types.ObjectId | null;
  webhookTag?: string;

  // Attribution
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
  utm_term?: string;
  utm_content?: string;
  referrer?: string;
  landingUrl?: string;
  /** Tracking link (/go/<code>) and channel the visitor came through. */
  trackingLinkId?: Types.ObjectId | null;
  trackingChannelId?: Types.ObjectId | null;

  // Technical metadata
  ip?: string;
  userAgent?: string;
  device?: "desktop" | "mobile" | "tablet";

  // CRM
  status: "new" | "contacted" | "joined" | "not-interested";
  notes?: string;
  isDuplicate: boolean;
  duplicateCount: number;

  createdAt: Date;
  updatedAt: Date;
}

const leadSchema = new Schema<ILead>(
  {
    name: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true, index: true },
    countryCode: { type: String, default: "+91", trim: true },
    email: { type: String, required: function (this: ILead) { return this.source !== "webhook"; }, lowercase: true, trim: true, index: true },
    age: { type: Number, required: function (this: ILead) { return this.source !== "webhook"; }, min: 18, max: 80 },
    profession: { type: String, required: function (this: ILead) { return this.source !== "webhook"; }, trim: true },
    capital: { type: String, required: function (this: ILead) { return this.source !== "webhook"; }, trim: true },
    country: { type: String, default: "India", trim: true },
    state: { type: String, default: "", trim: true, index: true },
    experience: { type: String, default: "", trim: true, index: true },

    partnerId: { type: Schema.Types.ObjectId, ref: "Partner", index: true },
    partnerSlug: { type: String, required: true, trim: true, index: true },
    partnerName: { type: String, required: true, trim: true },
    source: { type: String, enum: ["partner-page", "direct", "webhook"], default: "direct", index: true },
    webhookId: { type: Schema.Types.ObjectId, ref: "LeadWebhook", index: true },
    webhookTag: { type: String, trim: true, index: true },

    utm_source: { type: String, trim: true },
    utm_medium: { type: String, trim: true },
    utm_campaign: { type: String, trim: true },
    utm_term: { type: String, trim: true },
    utm_content: { type: String, trim: true },
    referrer: { type: String, trim: true },
    landingUrl: { type: String, trim: true },
    trackingLinkId: { type: Schema.Types.ObjectId, ref: "TrackingLink", default: null },
    trackingChannelId: { type: Schema.Types.ObjectId, ref: "TelegramGroup", default: null },

    ip: { type: String, trim: true },
    userAgent: { type: String, trim: true },
    device: { type: String, enum: ["desktop", "mobile", "tablet"], default: "desktop" },

    status: {
      type: String,
      enum: ["new", "contacted", "joined", "not-interested"],
      default: "new",
      index: true,
    },
    notes: { type: String, default: "", trim: true },
    isDuplicate: { type: Boolean, default: false, index: true },
    duplicateCount: { type: Number, default: 0 },
  },
  {
    timestamps: true,
  }
);

// High-speed compound indexes for queries and duplicate lookups
leadSchema.index({ partnerSlug: 1, phone: 1 });
leadSchema.index({ partnerSlug: 1, email: 1 });
leadSchema.index({ partnerSlug: 1, createdAt: -1 });
leadSchema.index({ createdAt: -1 });
leadSchema.index({ status: 1, createdAt: -1 });

export const Lead: Model<ILead> =
  defineModel<ILead>("Lead", leadSchema);
