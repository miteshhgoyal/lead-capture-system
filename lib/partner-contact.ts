/**
 * Applies a partner's phone / email change (partner Settings, onboarding, or admin edit).
 *   - the phone must be a real mobile number (same rule as the 50cr app: lib/validation/contact.ts checkMobile)
 *   - when the club account is already open, the change is sent to the club API FIRST; if that fails nothing is
 *     saved, so the club login can never stay on the old number while FCL shows the new one.
 * The caller saves the document afterwards.
 */
import type { HydratedDocument } from "mongoose";
import type { IPartner } from "@/lib/models/Partner";
import { checkMobile } from "@/lib/validation/contact";
import { syncClubAccount } from "@/lib/club";

export interface ContactInput {
  email?: string;
  phoneCountryCode?: string;
  phoneNumber?: string;
}

export type ContactResult = { ok: true; changed: boolean; clubSynced: boolean; clubMessage: string | null } | { ok: false; status: number; error: string };

export async function applyContactChange(partner: HydratedDocument<IPartner>, input: ContactInput): Promise<ContactResult> {
  const nextEmail = input.email ?? partner.email ?? "";
  const nextCode = input.phoneCountryCode ?? partner.phoneCountryCode ?? "";
  let nextNumber = input.phoneNumber ?? partner.phoneNumber ?? "";

  if (input.phoneCountryCode !== undefined || input.phoneNumber !== undefined) {
    const m = checkMobile(nextCode, nextNumber);
    if (!m.ok) return { ok: false, status: 400, error: m.error };
    nextNumber = m.number;
  }

  const changed =
    (input.email !== undefined && nextEmail !== (partner.email ?? "")) ||
    nextCode !== (partner.phoneCountryCode ?? "") ||
    nextNumber !== (partner.phoneNumber ?? "");

  if (input.email !== undefined) partner.email = nextEmail;
  if (input.phoneCountryCode !== undefined) partner.phoneCountryCode = nextCode;
  if (input.phoneCountryCode !== undefined || input.phoneNumber !== undefined) partner.phoneNumber = nextNumber;

  if (!changed || partner.club?.status !== "opened") return { ok: true, changed, clubSynced: false, clubMessage: null };

  const r = await syncClubAccount(partner.toObject() as IPartner);
  if (!r.ok) {
    return { ok: false, status: r.status >= 500 ? 502 : r.status, error: `Not saved: your club account login could not be updated (${r.error.replace(/^Account not opened: /, "")})` };
  }
  partner.set("club.message", r.message);
  partner.set("club.lastHttpStatus", r.httpStatus);
  if (r.externalId) partner.set("club.externalId", r.externalId);
  return { ok: true, changed, clubSynced: true, clubMessage: r.message };
}
