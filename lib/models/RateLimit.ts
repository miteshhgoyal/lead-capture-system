import { Schema, type Model } from "mongoose";
import { defineModel } from "./define";

export interface IRateLimit {
  key: string;
  count: number;
  resetAt: Date;
}

const schema = new Schema<IRateLimit>({
  key: { type: String, required: true, unique: true },
  count: { type: Number, default: 0 },
  resetAt: { type: Date, required: true },
});
// TTL: the window document disappears once resetAt passes.
schema.index({ resetAt: 1 }, { expireAfterSeconds: 0 });

export const RateLimit: Model<IRateLimit> = defineModel<IRateLimit>("RateLimit", schema);
