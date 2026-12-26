"use server";

import { redirect } from "next/navigation";
import { hashPasswordAsync, verifyPasswordAsync } from "@/lib/admin-auth";
import { dbConnect } from "@/lib/db";
import { Partner } from "@/lib/models/Partner";
import { createPartnerSession, getSignedInPartner, invalidatePartnerCache } from "@/lib/partner-auth";
import { passwordSchema } from "@/lib/validation/partner-portal";

export interface ChangePasswordState {
  error: string;
}

export async function changeDefaultPasswordAction(_prev: ChangePasswordState, formData: FormData): Promise<ChangePasswordState> {
  const session = await getSignedInPartner();
  if (!session) redirect("/partner/login");
  if (!session.mustChangePassword) redirect("/partner/portal");

  const parsed = passwordSchema.safeParse(String(formData.get("password") ?? ""));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Choose a longer password." };
  if (parsed.data !== String(formData.get("confirm") ?? "")) return { error: "The two passwords do not match." };

  await dbConnect();
  const current = await Partner.findById(session._id).select("+passwordHash").lean();
  if (await verifyPasswordAsync(parsed.data, current?.passwordHash ?? "")) {
    return { error: "Choose a password different from the default one." };
  }
  const passwordHash = await hashPasswordAsync(parsed.data);
  await Partner.updateOne({ _id: session._id }, { $set: { passwordHash, mustChangePassword: false } }, { runValidators: false });
  await invalidatePartnerCache(session._id, session.slug);
  // The old cookie stopped working with the old password.
  await createPartnerSession({ _id: session._id, passwordHash });
  redirect("/partner/portal");
}
