"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { BadgeCheck, Mail, Phone, ShieldCheck } from "lucide-react";
import { Badge, Button, Input } from "@/components/admin/AdminPrimitives";
import { useToast } from "@/components/admin/Toast";
import { PhoneInput, isValidMobile } from "@/components/partner/ContactFields";

export interface ContactState {
  email: string;
  phoneCountryCode: string;
  phoneNumber: string;
  verifyPhone: boolean;
  verifyEmail: boolean;
  phoneVerified: boolean;
  emailVerified: boolean;
}

type Sent = { id: string; masked: string; resendAt: string | null };

async function post(url: string, body: object, method = "POST") {
  const res = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  return { ok: res.ok && data.ok === true, data };
}
const msg = (d: Record<string, unknown>, f: string) => (typeof d.error === "string" && d.error) || f;
const digitsOnly = (s: string) => s.replace(/\D/g, "");

/**
 * Phone + email of the partner. When the admin requires verification, a changed (or not yet confirmed) value is saved
 * only after the otp.com code is entered; otherwise it is saved directly. Each field saves on its own.
 */
export function ContactEditor({ c, clubOpen, compact = false }: { c: ContactState; clubOpen: boolean; compact?: boolean }) {
  return (
    <div className={`grid gap-4 ${compact ? "" : "sm:grid-cols-2"}`}>
      <ContactField kind="phone" c={c} />
      <ContactField kind="email" c={c} />
      {clubOpen && (
        <p className="text-xs text-mute sm:col-span-2">
          Your club account signs in with this phone. Changing it moves the login to the new number and signs out the old one.
        </p>
      )}
    </div>
  );
}

function ContactField({ kind, c }: { kind: "phone" | "email"; c: ContactState }) {
  const router = useRouter();
  const { showToast } = useToast();
  const isPhone = kind === "phone";
  const [code, setCode] = useState(c.phoneCountryCode || "+91");
  const [number, setNumber] = useState(c.phoneNumber);
  const [email, setEmail] = useState(c.email);
  const [busy, setBusy] = useState<"" | "save" | "send" | "verify" | "resend">("");
  const [sent, setSent] = useState<Sent | null>(null);
  const [otp, setOtp] = useState("");
  const [now, setNow] = useState(() => Date.now());
  const [error, setError] = useState("");

  useEffect(() => {
    setCode(c.phoneCountryCode || "+91");
    setNumber(c.phoneNumber);
    setEmail(c.email);
  }, [c.phoneCountryCode, c.phoneNumber, c.email]);
  useEffect(() => {
    if (!sent?.resendAt) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [sent]);

  const required = isPhone ? c.verifyPhone : c.verifyEmail;
  const verified = isPhone ? c.phoneVerified : c.emailVerified;
  const dirty = isPhone ? code !== c.phoneCountryCode || digitsOnly(number) !== c.phoneNumber : email.trim().toLowerCase() !== c.email;
  const empty = isPhone ? !number.trim() : !email.trim();
  const valid = isPhone ? isValidMobile(code, number) : /^\S+@\S+\.\S+$/.test(email.trim());
  const needsCode = required && (dirty || !verified) && !empty;
  const resendIn = sent?.resendAt ? Math.max(0, Math.ceil((new Date(sent.resendAt).getTime() - now) / 1000)) : 0;

  const done = (d: Record<string, unknown>, text: string) => {
    setError("");
    showToast(d.clubSynced ? `${text} Your club account login now uses it.` : text, "success");
    setSent(null);
    setOtp("");
    router.refresh();
  };

  const save = async () => {
    setError("");
    setBusy("save");
    try {
      const body = isPhone ? { phoneCountryCode: code, phoneNumber: number } : { email: email.trim() };
      const { ok, data } = await post("/api/partner/me", body, "PATCH");
      if (ok) done(data, isPhone ? "Phone number saved." : "Email saved.");
      else setError(msg(data, "Could not save."));
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setBusy("");
    }
  };

  const send = async () => {
    setError("");
    setBusy("send");
    try {
      const body = isPhone ? { action: "send", channel: "phone", phoneCountryCode: code, phoneNumber: number } : { action: "send", channel: "email", email: email.trim() };
      const { ok, data } = await post("/api/partner/contact/otp", body);
      if (!ok) return setError(msg(data, "Could not send the code."));
      if (data.alreadyVerified) return done(data, isPhone ? "Phone number already verified." : "Email already verified.");
      setSent({ id: String(data.id), masked: String(data.masked ?? ""), resendAt: (data.resendAt as string | null) ?? null });
      setOtp("");
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setBusy("");
    }
  };

  const resend = async () => {
    setError("");
    if (!sent) return;
    setBusy("resend");
    try {
      const { ok, data } = await post("/api/partner/contact/otp", { action: "resend", id: sent.id });
      if (!ok) return setError(msg(data, "Could not resend the code."));
      setSent({ ...sent, resendAt: (data.resendAt as string | null) ?? null });
      showToast("A new code is on its way.", "info");
    } finally {
      setBusy("");
    }
  };

  const verify = async (value = otp) => {
    setError("");
    if (!sent || !/^\d{4,8}$/.test(value)) return;
    setBusy("verify");
    try {
      const { ok, data } = await post("/api/partner/contact/otp", { action: "verify", id: sent.id, code: value });
      if (ok) done(data, isPhone ? "Phone number verified." : "Email verified.");
      else {
        setError(msg(data, "Wrong code."));
        setOtp("");
      }
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setBusy("");
    }
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (sent) return void verify();
    if (!valid) return setError(isPhone ? "Enter a valid mobile number first." : "Enter a valid email first.");
    if (needsCode) return void send();
    if (dirty) return void save();
  };

  return (
    <form onSubmit={submit} className="min-w-0 space-y-2 rounded-[10px] border border-stone-border bg-pure-white p-3">
      <div className="flex items-center justify-between gap-2">
        <label className="flex items-center gap-2 text-[11px] font-medium uppercase tracking-wider text-warm-gray">
          {isPhone ? (
            <Phone className="size-3.5" strokeWidth={1.35} aria-hidden="true" />
          ) : (
            <Mail className="size-3.5" strokeWidth={1.35} aria-hidden="true" />
          )}
          {isPhone ? "Official phone" : "Official email"}
        </label>
        {!empty && !dirty && required && (
          verified ? (
            <Badge variant="up">
              <BadgeCheck className="size-3" strokeWidth={1.75} aria-hidden="true" /> Verified
            </Badge>
          ) : (
            <Badge variant="warn">Not verified</Badge>
          )
        )}
      </div>

      {isPhone ? (
        <PhoneInput code={code} number={number} onCode={(v) => { setCode(v); setSent(null); }} onNumber={(v) => { setNumber(v); setSent(null); }} required />
      ) : (
        <Input type="email" required value={email} onChange={(e) => { setEmail(e.target.value); setSent(null); }} autoComplete="email" placeholder="you@example.com" />
      )}

      {sent ? (
        <div className="space-y-2.5 border-t border-stone-border pt-3">
          <p className="flex items-center gap-1.5 text-xs text-warm-gray">
            <ShieldCheck className="size-3.5 shrink-0 text-blue-edge" strokeWidth={1.5} aria-hidden="true" />
            <span>
              Enter the code sent to <span className="font-medium text-ink-black">{sent.masked}</span>
            </span>
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <input
              inputMode="numeric"
              autoComplete="one-time-code"
              autoFocus
              maxLength={8}
              value={otp}
              onChange={(e) => {
                const v = e.target.value.replace(/\D/g, "").slice(0, 8);
                setOtp(v);
                if (v.length === 6) void verify(v);
              }}
              placeholder="••••••"
              aria-label="Verification code"
              className="h-8 w-32 rounded-[7px] border border-stone-muted bg-stone-canvas px-3 text-center font-mono text-base tracking-[0.35em] text-ink-black outline-none focus-visible:border-blue-edge focus-visible:ring-2 focus-visible:ring-blue-signal/30"
            />
            <Button type="submit" size="sm" loading={busy === "verify"} disabled={!!busy || otp.length < 4}>
              Verify
            </Button>
            <button
              type="button"
              onClick={resend}
              disabled={!!busy || resendIn > 0}
              className="text-xs font-medium text-blue-edge hover:underline disabled:text-ash-gray"
            >
              {resendIn > 0 ? `Resend in ${resendIn}s` : "Resend code"}
            </button>
          </div>
        </div>
      ) : (
        (dirty || needsCode) && (
          <Button type="submit" size="sm" loading={busy === "save" || busy === "send"} disabled={!!busy || !valid}>
            {needsCode ? "Send verification code" : "Save"}
          </Button>
        )
      )}
      {(error || (dirty && !empty && !valid)) && (
        <p role="alert" className="text-xs font-medium text-down">
          {error || (isPhone ? "Enter a valid mobile number." : "Enter a valid email address.")}
        </p>
      )}
    </form>
  );
}
