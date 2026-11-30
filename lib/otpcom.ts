/**
 * otp.com client (same API the 50cr app uses: https://api.otp.com/api/v1). otp.com creates, sends and checks the code;
 * we only keep its otp_id. The server key comes from Admin → Settings (otpcomApiKey), never from the browser.
 * Never log the key or a code.
 */
import { getSettings } from "@/lib/settings";

export class OtpError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly retryAfterSeconds: number | null = null
  ) {
    super(message);
    this.name = "OtpError";
  }
}

async function call<T>(path: string, body: object): Promise<T> {
  const s = await getSettings();
  const key = s.otpcomApiKey?.trim();
  if (!key) throw new OtpError(503, "NOT_CONFIGURED", "Verification codes are not set up yet. Please contact the admin.");
  const base = (s.otpcomBaseUrl?.trim() || "https://api.otp.com/api/v1").replace(/\/+$/, "");
  let res: Response;
  try {
    res = await fetch(`${base}${path}`, {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(body),
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });
  } catch {
    throw new OtpError(503, "UNAVAILABLE", "Could not reach the verification service. Please try again.");
  }
  const data = (await res.json().catch(() => null)) as (T & { error?: { type?: string; message?: string; retry_after?: number } }) | null;
  if (res.ok && data) return data;
  const type = data?.error?.type ?? "";
  const retry = Number(res.headers.get("retry-after") ?? data?.error?.retry_after) || null;
  console.warn(`[otpcom] ${path} failed: status=${res.status} type=${type || "unknown"}`);
  if (res.status === 429 || /RateLimit|Cooldown/.test(type)) {
    throw new OtpError(429, "RATE_LIMITED", retry ? `Please wait ${retry} seconds before asking for another code.` : "Too many attempts. Please try again later.", retry);
  }
  if (res.status === 401) throw new OtpError(503, "NOT_CONFIGURED", "Verification codes are not set up correctly. Please contact the admin.");
  if (res.status === 409 && type === "NoEnabledChannelError") throw new OtpError(400, "NO_CHANNEL", "We can't send a code to this number or email. Check it and try again.");
  if (res.status >= 400 && res.status < 500) throw new OtpError(400, "REJECTED", data?.error?.message || "The code could not be sent. Check the number or email.");
  throw new OtpError(503, "UNAVAILABLE", "The verification service is having trouble. Please try again.");
}

export async function sendOtp(recipient: string, clientIp?: string | null) {
  const r = await call<{ otp_id: string; masked_recipient?: string; expires_at?: string; resend_available_at?: string | null; channel?: string }>("/otp/send", {
    recipient,
    locale: "en",
    ...(clientIp && !/^(127\.|10\.|192\.168\.|::1|localhost)/.test(clientIp) ? { client_ip: clientIp } : {}),
  });
  return {
    otpId: r.otp_id,
    maskedRecipient: r.masked_recipient ?? null,
    channel: r.channel ?? null,
    expiresAt: r.expires_at ? new Date(r.expires_at) : new Date(Date.now() + 10 * 60 * 1000),
    resendAvailableAt: r.resend_available_at ? new Date(r.resend_available_at) : null,
  };
}

export async function resendOtp(otpId: string) {
  const r = await call<{ otp_id: string; masked_recipient?: string; expires_at?: string; resend_available_at?: string | null }>("/otp/resend", { otp_id: otpId });
  return {
    otpId: r.otp_id || otpId,
    maskedRecipient: r.masked_recipient ?? null,
    expiresAt: r.expires_at ? new Date(r.expires_at) : null,
    resendAvailableAt: r.resend_available_at ? new Date(r.resend_available_at) : null,
  };
}

export async function verifyOtp(otpId: string, code: string) {
  const r = await call<{ matched?: boolean; status?: string; attempts_remaining?: number | null }>("/otp/verify", { otp_id: otpId, code: String(code) });
  return { matched: r.matched === true, attemptsRemaining: r.attempts_remaining ?? null, status: r.status ?? null };
}
