import { Schema, type Model, type Types } from "mongoose";
import { defineModel } from "./define";

export interface IBynixLinkSetting {
  /** Set by the sub-admin. */
  url?: string | null;
  updatedAt?: Date | null;
  updatedBy?: string | null;
  /** Set by the admin: wins over `url` until the admin removes it. */
  overrideUrl?: string | null;
  overrideAt?: Date | null;
  overrideBy?: string | null;
}

export interface IAdminUser {
  _id: Types.ObjectId;
  email: string;
  passwordHash: string;
  name: string;
  /** superadmin/admin = full console; subadmin = only their own partners (see lib/admin-scope.ts); trader = only the AI broadcasts. */
  role: "superadmin" | "admin" | "subadmin" | "trader";
  isActive: boolean;
  phone?: string;
  /** Bynix account-opening link everyone below this sub-admin is sent to (see lib/bynix-links.ts). */
  bynixLink?: IBynixLinkSetting | null;
  /** Parent in the team tree: the sub-admin this account reports to (an admin or null = directly under the admin). */
  createdById?: Types.ObjectId | null;
  lastLoginAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const adminUserSchema = new Schema<IAdminUser>(
  {
    email: { type: String, required: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    name: { type: String, default: "Admin", trim: true },
    role: { type: String, enum: ["superadmin", "admin", "subadmin", "trader"], default: "admin" },
    isActive: { type: Boolean, default: true },
    phone: { type: String, trim: true },
    bynixLink: {
      type: {
        url: { type: String, default: null },
        updatedAt: { type: Date, default: null },
        updatedBy: { type: String, default: null },
        overrideUrl: { type: String, default: null },
        overrideAt: { type: Date, default: null },
        overrideBy: { type: String, default: null },
      },
      default: null,
      _id: false,
    },
    createdById: { type: Schema.Types.ObjectId, ref: "AdminUser", default: null },
    lastLoginAt: { type: Date },
  },
  {
    timestamps: true,
  }
);

adminUserSchema.index({ email: 1 }, { unique: true });
adminUserSchema.index({ createdById: 1 });

export const AdminUser: Model<IAdminUser> =
  defineModel<IAdminUser>("AdminUser", adminUserSchema);
