import { isValidObjectId } from "mongoose";
import { z } from "zod";
import { fail, json, readJson, sameOrigin } from "@/lib/http";
import { dbConnect } from "@/lib/db";
import { invalidatePartnerCache, partnerOr401 } from "@/lib/partner-auth";
import { clientIp, hit } from "@/lib/rate-limit";
import { Partner } from "@/lib/models/Partner";
import { ContactOtp } from "@/lib/models/ContactOtp";
import { OtpError, resendOtp, sendOtp, verifyOtp } from "@/lib/otpcom";
import { checkMobile, emailSchema, fullPhone } from "@/lib/validation/contact";
import { verificationPolicy } from "@/lib/contact-verification";
import { applyContactChange } from "@/lib/partner-contact";

export const maxDuration = 60;
const MAX_ATTEMPTS = 6;

const Body = z.discriminatedUnion("action", [
  z.object({ action: z.literal("send"), channel: z.literal("phone"), phoneCountryCode: z.string(), phoneNumber: z.string() }),
  z.object({ action: z.literal("send"), channel: z.literal("email"), email: z.string() }),
  z.object({ action: z.literal("resend"), id: z.string() }),
  z.object({ action: z.literal("verify"), id: z.string(), code: z.string().trim().regex(/^\d{4,8}$/, "Enter the code you received") }),
]);

const otpFail = (e: unknown) => {
  if (e instanceof OtpError) return fail(e.status, e.message, { code: e.code, retryAfter: e.retryAfterSeconds });
  throw e;
};

/**
 * Confirms a partner's new phone / email with an otp.com code before it is saved.
 *   send    { channel: "phone", phoneCountryCode, phoneNumber } | { channel: "email", email }  -> { id, masked, resendAt }
 *   resend  { id }
 *   verify  { id, code } -> saves the value (and moves the club login when the club account is open)
 */
export async function POST(req: Request): Promise<Response> {
  if (!sameOrigin(req)) return fail(403, "forbidden");
  const session = await partnerOr401();
  if (session instanceof Response) return session;

  const parsed = Body.safeParse(await readJson(req));
  if (!parsed.success) return fail(400, parsed.error.issues[0]?.message ?? "Invalid request");
  const b = parsed.data;
  await dbConnect();

  if (b.action === "send") {
    const rl = await hit(`contact_otp_${String(session._id)}`, 10, 3600);
    if (!rl.ok) return fail(429, "Too many codes requested. Try again in an hour.");
    const policy = await verificationPolicy();

    let target: string;
    let parts: { phoneCountryCode: string | null; phoneNumber: string | null } = { phoneCountryCode: null, phoneNumber: null };
    if (b.channel === "phone") {
      if (!policy.phone) return fail(400, "Phone verification is switched off. Just save the number.", { code: "NOT_REQUIRED" });
      const m = checkMobile(b.phoneCountryCode, b.phoneNumber);
      if (!m.ok) return fail(400, m.error);
      target = fullPhone(b.phoneCountryCode, m.number);
      parts = { phoneCountryCode: b.phoneCountryCode, phoneNumber: m.number };
      if (session.phoneVerifiedValue === target && fullPhone(session.phoneCountryCode, session.phoneNumber) === target) return json({ ok: true, alreadyVerified: true });
    } else {
      if (!policy.email) return fail(400, "Email verification is switched off. Just save the email.", { code: "NOT_REQUIRED" });
      const e = emailSchema.safeParse(b.email);
      if (!e.success) return fail(400, e.error.issues[0]?.message ?? "Enter a valid email address");
      target = e.data;
      if (session.emailVerifiedValue === target && session.email === target) return json({ ok: true, alreadyVerified: true });
    }

    try {
      const r = await sendOtp(target, clientIp(req));
      const doc = await ContactOtp.create({
        partnerId: session._id,
        channel: b.channel,
        target,
        ...parts,
        otpId: r.otpId,
        maskedRecipient: r.maskedRecipient,
        expiresAt: r.expiresAt,
        resendAvailableAt: r.resendAvailableAt,
      });
      return json({ ok: true, id: String(doc._id), masked: r.maskedRecipient ?? target, via: r.channel, expiresAt: r.expiresAt.toISOString(), resendAt: r.resendAvailableAt?.toISOString() ?? null });
    } catch (e) {
      return otpFail(e);
    }
  }

  if (!isValidObjectId(b.id)) return fail(400, "Invalid request");
  const rec = await ContactOtp.findOne({ _id: b.id, partnerId: session._id, verifiedAt: null });
  if (!rec) return fail(404, "This code request is no longer valid. Ask for a new code.");
  if (rec.expiresAt <= new Date()) return fail(410, "The code has expired. Ask for a new one.");

  if (b.action === "resend") {
    try {
      const r = await resendOtp(rec.otpId);
      rec.otpId = r.otpId;
      if (r.expiresAt) rec.expiresAt = r.expiresAt;
      rec.resendAvailableAt = r.resendAvailableAt;
      await rec.save();
      return json({ ok: true, id: String(rec._id), masked: r.maskedRecipient ?? rec.maskedRecipient, resendAt: r.resendAvailableAt?.toISOString() ?? null });
    } catch (e) {
      return otpFail(e);
    }
  }

  // verify
  if (rec.attempts >= MAX_ATTEMPTS) return fail(429, "Too many wrong codes. Ask for a new code.");
  rec.attempts += 1;
  await rec.save();
  let matched = false;
  let attemptsRemaining: number | null = null;
  try {
    const r = await verifyOtp(rec.otpId, b.code);
    matched = r.matched;
    attemptsRemaining = r.attemptsRemaining;
  } catch (e) {
    return otpFail(e);
  }
  if (!matched) {
    return fail(400, attemptsRemaining != null ? `Wrong code. ${attemptsRemaining} attempt${attemptsRemaining === 1 ? "" : "s"} left.` : "Wrong code. Please check and try again.");
  }

  const partner = await Partner.findById(session._id);
  if (!partner || !partner.isActive) return fail(401, "unauthorized");
  const input = rec.channel === "phone" ? { phoneCountryCode: rec.phoneCountryCode ?? "", phoneNumber: rec.phoneNumber ?? "" } : { email: rec.target };
  const contact = await applyContactChange(partner, input);
  if (!contact.ok) return fail(contact.status, contact.error);
  const now = new Date();
  if (rec.channel === "phone") {
    partner.phoneVerifiedValue = fullPhone(partner.phoneCountryCode, partner.phoneNumber);
    partner.phoneVerifiedAt = now;
  } else {
    partner.emailVerifiedValue = (partner.email ?? "").toLowerCase();
    partner.emailVerifiedAt = now;
  }
  await partner.save();
  await invalidatePartnerCache(partner._id, partner.slug);
  rec.verifiedAt = now;
  await rec.save();
  return json({ ok: true, verified: rec.channel, clubSynced: contact.clubSynced, clubMessage: contact.clubMessage });
}
