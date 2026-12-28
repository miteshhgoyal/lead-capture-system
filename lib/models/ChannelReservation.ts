import { Schema, type Model, type Types } from "mongoose";
import { defineModel } from "./define";

/**
 * A channel made on our Telegram account from the sign-up form, before the partner exists.
 * The token is chosen by the visitor's browser: only that browser can claim the channel, and retrying with it
 * finishes the same channel instead of making another one.
 */
export interface IChannelReservation {
  _id: Types.ObjectId;
  token: string;
  email: string;
  title: string;
  sessionId?: string | null;
  chatId?: string | null;
  accessHash?: string | null;
  username?: string | null;
  /** Set once the channel is complete (bot added). */
  link?: string | null;
  /** Set just before asking Telegram for the channel, so a lost reply is found again. */
  startedAt?: Date | null;
  partnerId?: Types.ObjectId | null;
  /** One-person invite for the partner; whoever joins with it is made admin. */
  ownerInvite?: string | null;
  adminAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const schema = new Schema<IChannelReservation>(
  {
    token: { type: String, required: true },
    email: { type: String, default: "", lowercase: true, trim: true },
    title: { type: String, required: true },
    sessionId: { type: String, default: null },
    chatId: { type: String, default: null },
    accessHash: { type: String, default: null },
    username: { type: String, default: null },
    link: { type: String, default: null },
    startedAt: { type: Date, default: null },
    partnerId: { type: Schema.Types.ObjectId, ref: "Partner", default: null },
    ownerInvite: { type: String, default: null },
    adminAt: { type: Date, default: null },
  },
  { timestamps: true }
);
schema.index({ token: 1 }, { unique: true });
schema.index({ chatId: 1 });
schema.index({ partnerId: 1 });

export const ChannelReservation: Model<IChannelReservation> = defineModel<IChannelReservation>("ChannelReservation", schema);
