import { Schema, type Model, type Types } from "mongoose";
import { defineModel } from "./define";

/** One otp.com verification of a partner's new phone or email (onboarding / Settings). */
export interface IContactOtp {
  _id: Types.ObjectId;
  partnerId: Types.ObjectId;
  channel: "phone" | "email";
  /** E.164 phone or lowercase email being verified. */
  target: string;
  /** For phone: the parts to save once verified. */
  phoneCountryCode?: string | null;
  phoneNumber?: string | null;
  otpId: string;
  maskedRecipient?: string | null;
  expiresAt: Date;
  resendAvailableAt?: Date | null;
  verifiedAt?: Date | null;
  attempts: number;
  createdAt: Date;
}

const contactOtpSchema = new Schema<IContactOtp>(
  {
    partnerId: { type: Schema.Types.ObjectId, ref: "Partner", required: true, index: true },
    channel: { type: String, enum: ["phone", "email"], required: true },
    target: { type: String, required: true },
    phoneCountryCode: { type: String, default: null },
    phoneNumber: { type: String, default: null },
    otpId: { type: String, required: true },
    maskedRecipient: { type: String, default: null },
    expiresAt: { type: Date, required: true },
    resendAvailableAt: { type: Date, default: null },
    verifiedAt: { type: Date, default: null },
    attempts: { type: Number, default: 0 },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);
contactOtpSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 24 * 3600 });

export const ContactOtp: Model<IContactOtp> = defineModel<IContactOtp>("ContactOtp", contactOtpSchema);
