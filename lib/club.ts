/**
 * Onboarding step "Open club account".
 * POSTs everything we know about the partner (JSON) to the URL the admin set in
 * Settings → "Club account API URL", and treats the step as done only when the
 * response is JSON with `success: true`.
 *
 * Request body:
 *   { event: "open_club_account", requestId, partner: { id, name, email, phone, phoneCountryCode,
 *     phoneNumber, slug, landingPageUrl, telegramLink, telegramChannel, whatsappGroupLink,
 *     bynixReferralLink, createdAt }, requestedAt }
 * Headers: Content-Type: application/json, Idempotency-Key: <requestId>,
 *   and when a secret is set: Authorization: Bearer <secret>, X-Api-Key: <secret>
 * Success response: { "success": true, "accountId"?: "...", "message"?: "..." }
 * Anything else (non-2xx, not JSON, success !== true) is a failure; `message` / `error` from the body is shown.
 */
import { getSettings } from "@/lib/settings";
import { fullPhone } from "@/lib/validation/contact";
import { channelUsername } from "@/lib/telegram/links";
import type { IPartner } from "@/lib/models/Partner";

const TIMEOUT_MS = 30_000;

export type ClubResult =
  | { ok: true; externalId: string | null; message: string | null; httpStatus: number }
  | { ok: false; status: number; error: string; httpStatus: number | null; configError?: boolean };

export function missingClubDetails(p: Pick<IPartner, "name" | "email" | "phoneCountryCode" | "phoneNumber">): string[] {
  const m: string[] = [];
  if (!p.name?.trim()) m.push("name");
  if (!p.email?.trim()) m.push("email");
  if (!p.phoneCountryCode || !p.phoneNumber) m.push("phone number");
  return m;
}

export type ClubEvent = "open_club_account" | "update_club_account";

export function clubPayload(p: IPartner, requestId: string, event: ClubEvent = "open_club_account") {
  const site = (process.env.NEXT_PUBLIC_SITE_URL ?? "").trim().replace(/\/+$/, "");
  return {
    event,
    requestId,
    requestedAt: new Date().toISOString(),
    partner: {
      id: String(p._id),
      name: p.name,
      email: p.email ?? "",
      phone: fullPhone(p.phoneCountryCode, p.phoneNumber),
      phoneCountryCode: p.phoneCountryCode ?? "",
      phoneNumber: p.phoneNumber ?? "",
      slug: p.slug,
      landingPageUrl: site ? `${site}/${p.slug}` : `/${p.slug}`,
      telegramLink: p.telegramLink,
      telegramChannel: channelUsername(p.telegramLink),
      whatsappGroupLink: p.whatsappGroupLink ?? "",
      bynixReferralLink: p.bynixReferralLink ?? "",
      createdAt: p.createdAt ? new Date(p.createdAt).toISOString() : null,
    },
  };
}

const pickStr = (o: Record<string, unknown>, keys: string[]): string | null => {
  for (const k of keys) {
    const v = o[k];
    if (typeof v === "string" && v.trim()) return v.trim().slice(0, 300);
    if (typeof v === "number") return String(v);
  }
  return null;
};

export const openClubAccount = (p: IPartner) => callClubApi(p, "open_club_account");

/**
 * The partner's phone / email changed after the club account was opened: send the new details so the account's
 * login moves to them (the receiving side ends the old number's access and sessions).
 */
export const syncClubAccount = (p: IPartner) => callClubApi(p, "update_club_account");

async function callClubApi(p: IPartner, event: ClubEvent): Promise<ClubResult> {
  const missing = missingClubDetails(p);
  if (missing.length) return { ok: false, status: 400, error: `Add your ${missing.join(", ")} first.`, httpStatus: null };

  const { clubAccountApiUrl, clubAccountApiSecret } = await getSettings();
  const url = clubAccountApiUrl?.trim();
  if (!url) return { ok: false, status: 503, error: "Club account opening is not set up yet. Please contact the admin.", httpStatus: null, configError: true };

  // Same id on retries of the same partner (opening), so the receiving API can dedupe; updates get their own id.
  const requestId = event === "open_club_account" ? `club_${String(p._id)}` : `club_${String(p._id)}_update_${Date.now()}`;
  const headers: Record<string, string> = { "Content-Type": "application/json", Accept: "application/json", "Idempotency-Key": requestId };
  if (clubAccountApiSecret) {
    headers.Authorization = `Bearer ${clubAccountApiSecret}`;
    headers["X-Api-Key"] = clubAccountApiSecret;
  }

  let res: Response;
  try {
    res = await fetch(url, {
      method: "POST",
      headers,
      body: JSON.stringify(clubPayload(p, requestId, event)),
      cache: "no-store",
      redirect: "follow",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (e) {
    const timeout = e instanceof Error && (e.name === "TimeoutError" || e.name === "AbortError");
    return { ok: false, status: 502, error: timeout ? "The account service took too long to answer. Please try again." : "Could not reach the account service. Please try again.", httpStatus: 0 };
  }

  const text = await res.text().catch(() => "");
  let body: Record<string, unknown> = {};
  try {
    const parsed = JSON.parse(text) as unknown;
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) body = parsed as Record<string, unknown>;
  } catch {
    return { ok: false, status: 502, error: `The account service sent an invalid response (HTTP ${res.status}).`, httpStatus: res.status };
  }

  const message = pickStr(body, ["message", "msg", "detail"]);
  if (res.ok && body.success === true) {
    const data = body.data && typeof body.data === "object" ? (body.data as Record<string, unknown>) : {};
    const externalId = pickStr(body, ["accountId", "account_id", "clientId", "client_id", "id"]) ?? pickStr(data, ["accountId", "account_id", "clientId", "client_id", "id"]);
    return { ok: true, externalId, message, httpStatus: res.status };
  }
  const reason = pickStr(body, ["message", "msg", "detail", "error"]) ?? `HTTP ${res.status}`;
  return { ok: false, status: 502, error: `Account not opened: ${reason}`, httpStatus: res.status };
}
