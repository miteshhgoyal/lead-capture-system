import { revalidatePath } from "next/cache";
import { fail, json, readJson, sameOrigin } from "@/lib/http";
import { dbConnect } from "@/lib/db";
import { Partner } from "@/lib/models/Partner";
import { hashPasswordAsync, verifyPasswordAsync } from "@/lib/admin-auth";
import { createPartnerSession, invalidatePartnerCache, partnerOr401 } from "@/lib/partner-auth";
import { PartnerSelfUpdateSchema } from "@/lib/validation/partner-portal";
import { applyContactChange } from "@/lib/partner-contact";
import { verificationPolicy } from "@/lib/contact-verification";
import { checkMobile, fullPhone } from "@/lib/validation/contact";

/** A partner edits their own page details / colour / logo, or changes their password. */
export async function PATCH(req: Request): Promise<Response> {
  if (!sameOrigin(req)) return fail(403, "forbidden");
  const session = await partnerOr401();
  if (session instanceof Response) return session;

  const parsed = PartnerSelfUpdateSchema.safeParse(await readJson(req));
  if (!parsed.success) return fail(400, parsed.error.issues[0]?.message ?? "Invalid details");
  const d = parsed.data;

  await dbConnect();
  const partner = await Partner.findById(session._id).select("+passwordHash");
  if (!partner || !partner.isActive) return fail(401, "unauthorized");

  if (d.name !== undefined) partner.name = d.name;
  if (d.telegramLink !== undefined) partner.telegramLink = d.telegramLink;
  if (d.whatsappGroupLink !== undefined) partner.whatsappGroupLink = d.whatsappGroupLink;
  if (d.tagline !== undefined) partner.tagline = d.tagline;
  if (d.mentorBio !== undefined) partner.mentorBio = d.mentorBio;
  if (d.logoUrl !== undefined) partner.logoUrl = d.logoUrl;
  if (d.logoStyle !== undefined) partner.logoStyle = d.logoStyle;
  if (d.style !== undefined) partner.style = d.style;
  if (d.telegramAutoApprove !== undefined) partner.telegramAutoApprove = d.telegramAutoApprove;
  if (d.bynixReferralLink !== undefined) partner.bynixReferralLink = d.bynixReferralLink || undefined;
  if (d.testimonials !== undefined) partner.testimonials = d.testimonials;
  if (d.introVideoUrl !== undefined) partner.introVideoUrl = d.introVideoUrl || undefined;
  if (d.socialLinks !== undefined) partner.socialLinks = d.socialLinks;
  if (d.primaryColor !== undefined) partner.theme = { primaryColor: d.primaryColor };

  let newHash: string | undefined;
  if (d.newPassword) {
    if (!d.currentPassword || !(await verifyPasswordAsync(d.currentPassword, partner.passwordHash ?? ""))) {
      return fail(400, "Current password is incorrect.");
    }
  }

  // Admin turned on code verification: a changed phone / email must go through /api/partner/contact/otp instead.
  if (d.email !== undefined || d.phoneCountryCode !== undefined || d.phoneNumber !== undefined) {
    const policy = await verificationPolicy();
    const nextCode = d.phoneCountryCode ?? partner.phoneCountryCode ?? "";
    const m = checkMobile(nextCode, d.phoneNumber ?? partner.phoneNumber ?? "");
    const nextPhone = m.ok ? fullPhone(nextCode, m.number) : "";
    if (policy.phone && (d.phoneCountryCode !== undefined || d.phoneNumber !== undefined) && nextPhone !== fullPhone(partner.phoneCountryCode, partner.phoneNumber)) {
      return fail(400, "Confirm your new phone number with the code we send you.", { code: "VERIFICATION_REQUIRED", field: "phone" });
    }
    if (policy.email && d.email !== undefined && d.email !== (partner.email ?? "")) {
      return fail(400, "Confirm your new email with the code we send you.", { code: "VERIFICATION_REQUIRED", field: "email" });
    }
  }

  // Phone / email: validated like the 50cr app, and moved on the club account first when it is already open.
  const contact = await applyContactChange(partner, { email: d.email, phoneCountryCode: d.phoneCountryCode, phoneNumber: d.phoneNumber });
  if (!contact.ok) return fail(contact.status, contact.error);

  if (d.newPassword) {
    newHash = await hashPasswordAsync(d.newPassword);
    partner.passwordHash = newHash;
  }

  await partner.save();
  await invalidatePartnerCache(partner._id, partner.slug);
  // Guard against fields being dropped silently (e.g. a stale schema): report it instead of a false "saved".
  const fresh = await Partner.findById(partner._id).select("email phoneCountryCode phoneNumber bynixReferralLink").lean();
  const lost = (["email", "phoneCountryCode", "phoneNumber"] as const).filter((k) => d[k] !== undefined && fresh?.[k] !== partner[k]);
  if (lost.length) {
    console.error("[partner/me] fields not persisted:", lost);
    return fail(500, "Your details could not be saved. Please try again.");
  }
  // Password change invalidates every session (including this one): issue a fresh cookie.
  if (newHash) await createPartnerSession({ _id: partner._id, passwordHash: newHash });

  try {
    revalidatePath(`/${partner.slug}`);
    revalidatePath("/partners");
  } catch {
    /* ignore */
  }
  return json({
    ok: true,
    clubSynced: contact.clubSynced,
    clubMessage: contact.clubMessage,
    partner: {
      email: fresh?.email ?? "",
      phoneCountryCode: fresh?.phoneCountryCode ?? "",
      phoneNumber: fresh?.phoneNumber ?? "",
      bynixReferralLink: fresh?.bynixReferralLink ?? "",
    },
  });
}
