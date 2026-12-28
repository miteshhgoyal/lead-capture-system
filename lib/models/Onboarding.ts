/**
 * One row per IB CRM lead being onboarded. It is the memory that makes retries safe:
 * a step that is "done" is never run again, so there is never a second channel, page or login.
 */
import { Schema, type Model, type Types } from "mongoose";
import { defineModel } from "./define";

export type StepStatus = "pending" | "done" | "failed";
/**
 * sent     older rows: an invitation message reached the lead
 * manual   the invite link is ready and staff send it by hand
 * joined   they joined, but making them admin has not worked yet
 * admin    they are an admin of the channel
 */
export type InviteStatus = "pending" | "sent" | "manual" | "joined" | "admin" | "failed";

export interface IOnboarding {
  _id: Types.ObjectId;
  externalRef: string;
  name: string;
  email: string;
  phone: string;
  color: string;
  channelMode: "own" | "ours";
  channelInput: string;
  preferredUsername: string;
  ownerEmails: string[];
  partnerId?: Types.ObjectId | null;
  /** True when this flow set the default password on the account. */
  accountCreated: boolean;
  channel: {
    status: StepStatus;
    error: string | null;
    link: string | null;
    title: string | null;
    /** Only for channels we create. */
    chatId: string | null;
    accessHash: string | null;
    username: string | null;
    sessionId: string | null;
    /** Set just before asking Telegram to create the channel, so a lost reply can be recovered. */
    startedAt: Date | null;
  };
  page: { status: StepStatus; error: string | null };
  invite: {
    status: InviteStatus;
    error: string | null;
    link: string | null;
    /** False on links made when they were good for one person only. */
    reusable: boolean;
    userId: string | null;
    userAccessHash: string | null;
    joinedName: string | null;
    checkedAt: Date | null;
  };
  lockedUntil: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const text = { type: String, default: null };
const step = { type: String, enum: ["pending", "done", "failed"], default: "pending" };

const schema = new Schema<IOnboarding>(
  {
    externalRef: { type: String, required: true },
    name: { type: String, required: true },
    email: { type: String, required: true, lowercase: true },
    phone: { type: String, default: "" },
    color: { type: String, required: true },
    channelMode: { type: String, enum: ["own", "ours"], required: true },
    channelInput: { type: String, default: "" },
    preferredUsername: { type: String, default: "" },
    ownerEmails: { type: [String], default: [] },
    partnerId: { type: Schema.Types.ObjectId, ref: "Partner", default: null },
    accountCreated: { type: Boolean, default: false },
    channel: {
      status: step,
      error: text,
      link: text,
      title: text,
      chatId: text,
      accessHash: text,
      username: text,
      sessionId: text,
      startedAt: { type: Date, default: null },
    },
    page: { status: step, error: text },
    invite: {
      status: { type: String, enum: ["pending", "sent", "manual", "joined", "admin", "failed"], default: "pending" },
      error: text,
      link: text,
      reusable: { type: Boolean, default: false },
      userId: text,
      userAccessHash: text,
      joinedName: text,
      checkedAt: { type: Date, default: null },
    },
    lockedUntil: { type: Date, default: null },
  },
  { timestamps: true }
);

schema.index({ externalRef: 1 }, { unique: true });
schema.index({ "invite.status": 1, "invite.checkedAt": 1 });

export const Onboarding: Model<IOnboarding> = defineModel<IOnboarding>("Onboarding", schema);
