import { Schema, type Model } from "mongoose";
import { defineModel } from "./define";

/** Global rules for which payments count as partner revenue (single doc, key "main"). */
export interface IRevenueRule {
  key: "main";
  /** Only count payments paid inside [startDate, endDate]. Either end may be empty = open (infinite). */
  useDateWindow: boolean;
  startDate: string | null; // YYYY-MM-DD (IST)
  endDate: string | null; // YYYY-MM-DD (IST)
  /** Only count payments made on/after the lead first came into our pool from a partner. */
  afterLeadOnly: boolean;
  updatedAt?: Date;
}

const schema = new Schema<IRevenueRule>(
  {
    key: { type: String, required: true, unique: true, default: "main" },
    useDateWindow: { type: Boolean, default: false },
    startDate: { type: String, default: null },
    endDate: { type: String, default: null },
    afterLeadOnly: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export const RevenueRule: Model<IRevenueRule> = defineModel<IRevenueRule>("RevenueRule", schema);
