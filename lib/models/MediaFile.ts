import { Schema, type Model, type Types } from "mongoose";
import { defineModel } from "./define";

export type MediaKind = "photo" | "video" | "animation";
/** A photo, GIF or video attached to a Telegram message. Stored in pieces, removed automatically at expiresAt. */
export interface IMediaFile {
  _id: Types.ObjectId;
  ownerAdminId?: Types.ObjectId | null;
  name: string;
  mime: string;
  kind: MediaKind;
  size: number;
  parts: number;
  ready: boolean;
  /** Telegram's file id per bot, so a file is uploaded once and reused for every recipient. */
  fileIds: Record<string, string>;
  expiresAt: Date;
}
const fileSchema = new Schema<IMediaFile>(
  {
    ownerAdminId: { type: Schema.Types.ObjectId, default: null }, name: { type: String, default: "" }, mime: { type: String, required: true }, kind: { type: String, required: true },
    size: { type: Number, required: true }, parts: { type: Number, required: true }, ready: { type: Boolean, default: false }, fileIds: { type: Schema.Types.Mixed, default: {} }, expiresAt: { type: Date, required: true },
  },
  { versionKey: false, minimize: false }
);
fileSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
export const MediaFile: Model<IMediaFile> = defineModel<IMediaFile>("MediaFile", fileSchema);

export interface IMediaPart { _id: Types.ObjectId; fileId: Types.ObjectId; n: number; data: Buffer; expiresAt: Date }
const partSchema = new Schema<IMediaPart>({ fileId: { type: Schema.Types.ObjectId, required: true }, n: { type: Number, required: true }, data: { type: Buffer, required: true }, expiresAt: { type: Date, required: true } }, { versionKey: false });
partSchema.index({ fileId: 1, n: 1 }, { unique: true });
partSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
export const MediaPart: Model<IMediaPart> = defineModel<IMediaPart>("MediaPart", partSchema);
