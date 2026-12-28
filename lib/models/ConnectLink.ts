import { Schema, type Model, type Types } from "mongoose";
import { defineModel } from "./define";

/**
 * An admin's or sub-admin's lasting "connect your channel" link. Anyone they share it with presses Start in the
 * bot, then every channel they add the bot to is connected to the link's owner. A new link ends the old one.
 */
export interface IConnectLink {
  _id: Types.ObjectId;
  /** null: the admin. */
  ownerAdminId: Types.ObjectId | null;
  code: string;
  /** Telegram user ids that pressed Start with the current code. */
  users: string[];
  createdAt: Date;
  updatedAt: Date;
}

const schema = new Schema<IConnectLink>(
  {
    ownerAdminId: { type: Schema.Types.ObjectId, ref: "AdminUser", default: null },
    code: { type: String, required: true },
    users: { type: [String], default: [] },
  },
  { timestamps: true }
);
schema.index({ ownerAdminId: 1 }, { unique: true });
schema.index({ code: 1 }, { unique: true });
schema.index({ users: 1 });

export const ConnectLink: Model<IConnectLink> = defineModel<IConnectLink>("ConnectLink", schema);
