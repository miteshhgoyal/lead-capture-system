import { Schema, type Model, type Types } from "mongoose";
import { defineModel } from "./define";

export interface IAdminUser {
  _id: Types.ObjectId;
  email: string;
  passwordHash: string;
  name: string;
  /** superadmin/admin = full console; subadmin = only their own partners (see lib/admin-scope.ts). */
  role: "superadmin" | "admin" | "subadmin";
  isActive: boolean;
  phone?: string;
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
    role: { type: String, enum: ["superadmin", "admin", "subadmin"], default: "admin" },
    isActive: { type: Boolean, default: true },
    phone: { type: String, trim: true },
    createdById: { type: Schema.Types.ObjectId, ref: "AdminUser", default: null },
    lastLoginAt: { type: Date },
  },
  {
    timestamps: true,
  }
);

adminUserSchema.index({ email: 1 }, { unique: true });

export const AdminUser: Model<IAdminUser> =
  defineModel<IAdminUser>("AdminUser", adminUserSchema);
