"use client";

import { useEffect, useId, useState, useTransition } from "react";
import { ArrowLeft, ArrowRight, Check, Lock, MessageCircle, Send } from "lucide-react";
import { CAPITAL_OPTIONS, LeadFormSchema, PROFESSION_OPTIONS } from "@/lib/validation/lead";
import { COUNTRIES, type CountryOption } from "./country-data";
import { Confetti } from "./Confetti";

interface ProLeadFormProps {
  partnerSlug?: string;
  partnerName?: string;
  telegramLink?: string;
  whatsappLink?: string;
  className?: string;
}

/**
 * Progressive 2-step lead form for Pro styles, built strictly against the existing
 * POST /api/leads contract (Hard Rule 10). Step 1 captures Name + WhatsApp phone;
 * Step 2 captures Email, Capital, Age, Profession, Country and submits to /api/leads.
 */
export function ProLeadForm({
  partnerSlug = "direct",
  telegramLink = "",
  whatsappLink = "",
  className = "",
}: ProLeadFormProps) {
  const uid = useId();
  const fid = (f: string) => `${uid}-${f}`;
  const eid = (f: string) => `${uid}-${f}-err`;

  const [step, setStep] = useState<1 | 2>(1);
  const [name, setName] = useState("");
  const [country, setCountry] = useState<CountryOption>(COUNTRIES[0]);
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [capital, setCapital] = useState("");
  const [age, setAge] = useState("");
  const [profession, setProfession] = useState("");
  const [honeypot, setHoneypot] = useState("");
  const [tracking, setTracking] = useState<Record<string, string | undefined>>({});

  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [isPending, startTransition] = useTransition();
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [submittedTelegramLink, setSubmittedTelegramLink] = useState(telegramLink);
  const [submittedWhatsappLink, setSubmittedWhatsappLink] = useState(whatsappLink);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setTracking({
      utm_source: params.get("utm_source") || undefined,
      utm_medium: params.get("utm_medium") || undefined,
      utm_campaign: params.get("utm_campaign") || undefined,
      utm_term: params.get("utm_term") || undefined,
      utm_content: params.get("utm_content") || undefined,
      referrer: document.referrer || undefined,
      landingUrl: window.location.href,
    });
  }, []);

  const inputCls =
    "min-h-[44px] w-full rounded-[var(--radius-xl,0.75rem)] border border-hairline bg-bg px-3.5 py-2.5 text-base text-ink placeholder:text-faint transition focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20 sm:text-sm";

  const goStep2 = () => {
    setFormError(null);
    const errs: Record<string, string> = {};
    if (name.trim().length < 2) errs.name = "Enter your full name (at least 2 characters)";
    const digits = phone.replace(/\D/g, "");
    if (digits.length < 6 || digits.length > 15) errs.phone = "Enter a valid WhatsApp number";
    if (Object.keys(errs).length > 0) {
      setFieldErrors(errs);
      setFormError("Please complete your name and WhatsApp number.");
      return;
    }
    setFieldErrors({});
    setStep(2);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (step === 1) {
      goStep2();
      return;
    }

    setFormError(null);
    setFieldErrors({});

    const parsed = LeadFormSchema.safeParse({
      name: name.trim(),
      countryCode: country.dialCode,
      phone: phone.trim(),
      capital,
      email: email.trim().toLowerCase(),
      age: parseInt(age, 10),
      profession,
      country: country.name,
      hp_company: honeypot,
      ...tracking,
    });

    if (!parsed.success) {
      const errs: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? "");
        if (key && !errs[key]) errs[key] = issue.message;
      }
      setFieldErrors(errs);
      setFormError("Please check the highlighted details below.");
      return;
    }

    startTransition(async () => {
      try {
        const res = await fetch("/api/leads", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...parsed.data, partnerSlug }),
        });
        const data = (await res.json()) as {
          ok?: boolean;
          error?: string;
          telegramLink?: string;
          whatsappLink?: string;
        };
        if (!res.ok || !data.ok) {
          setFormError(data.error || "Could not submit. Please try again.");
          return;
        }
        setSubmittedTelegramLink(data.telegramLink || telegramLink);
        setSubmittedWhatsappLink(data.whatsappLink || whatsappLink);
        setIsSubmitted(true);
      } catch (err: unknown) {
        setFormError(err instanceof Error ? err.message : "Network error. Please try again.");
      }
    });
  };

  if (isSubmitted) {
    return (
      <div
        id="lead-form"
        data-solid
        className={`relative scroll-mt-24 overflow-hidden rounded-[var(--radius-3xl,1.5rem)] border border-hairline-strong bg-card p-6 text-center shadow-xl sm:p-8 ${className}`.trim()}
      >
        <Confetti />
        <div className="relative z-10 flex flex-col items-center">
          <span className="flex size-14 items-center justify-center rounded-2xl bg-up/10 text-up">
            <Check className="size-7" strokeWidth={2.5} aria-hidden="true" />
          </span>
          <h3 className="rt-h mt-4 text-2xl font-bold text-ink">You&apos;re Registered, {name.split(" ")[0]}!</h3>
          <p className="mt-2 text-sm text-mute">
            Your joining pass has been sent to{" "}
            <strong className="text-ink">
              {country.dialCode} {phone}
            </strong>{" "}
            and <strong className="break-all text-ink">{email}</strong>.
          </p>

          {(submittedTelegramLink || submittedWhatsappLink) && (
            <div className="mt-6 flex w-full flex-col gap-2.5">
              {submittedTelegramLink && (
                <a
                  href={submittedTelegramLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rt-btn min-h-[48px] w-full px-5 py-3 text-sm"
                >
                  <Send className="size-4" aria-hidden="true" />
                  Join Telegram Community
                </a>
              )}
              {submittedWhatsappLink && (
                <a
                  href={submittedWhatsappLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-[var(--radius-xl,0.75rem)] border border-hairline-strong bg-bg px-5 py-3 text-sm font-semibold text-ink transition hover:border-accent"
                >
                  <MessageCircle className="size-4 text-accent" aria-hidden="true" />
                  Join WhatsApp Group
                </a>
              )}
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div
      id="lead-form"
      data-solid
      className={`relative scroll-mt-24 rounded-[var(--radius-3xl,1.5rem)] border border-hairline-strong bg-card p-5 shadow-xl sm:p-7 ${className}`.trim()}
    >
      <div className="mb-5 flex items-center justify-between gap-2">
        <div>
          <span className="pro-mono text-[10px] font-bold uppercase tracking-widest" style={{ color: "var(--accent-text, var(--accent))" }}>
            STEP {step} OF 2 · FREE PASS
          </span>
          <h3 className="rt-h mt-1 text-xl font-bold text-ink sm:text-2xl">
            {step === 1 ? "Reserve Your Free Seat" : "Complete Your Pass"}
          </h3>
        </div>
        <div className="flex gap-1" aria-hidden="true">
          <span className="h-1.5 w-6 rounded-full bg-accent" />
          <span className={`h-1.5 w-6 rounded-full ${step === 2 ? "bg-accent" : "bg-hairline"}`} />
        </div>
      </div>

      {formError && (
        <div role="alert" aria-live="polite" className="mb-4 rounded-xl border border-down/25 bg-down/10 p-3 text-xs text-down">
          {formError}
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <input
          type="text"
          name="hp_company"
          value={honeypot}
          onChange={(e) => setHoneypot(e.target.value)}
          className="hidden"
          tabIndex={-1}
          autoComplete="off"
          aria-hidden="true"
        />

        {step === 1 ? (
          <>
            <div>
              <label htmlFor={fid("name")} className="mb-1.5 block text-xs font-semibold text-ink">
                Your Name <span className="text-down" aria-hidden="true">*</span>
              </label>
              <input
                id={fid("name")}
                type="text"
                required
                autoComplete="name"
                placeholder="e.g. Rahul Sharma"
                value={name}
                aria-invalid={Boolean(fieldErrors.name) || undefined}
                aria-describedby={fieldErrors.name ? eid("name") : undefined}
                onChange={(e) => setName(e.target.value)}
                className={inputCls}
              />
              {fieldErrors.name && (
                <p id={eid("name")} className="mt-1 text-[11px] text-down">
                  {fieldErrors.name}
                </p>
              )}
            </div>

            <div>
              <label htmlFor={fid("phone")} className="mb-1.5 block text-xs font-semibold text-ink">
                WhatsApp Number <span className="font-normal text-mute">(for Zoom link)</span>{" "}
                <span className="text-down" aria-hidden="true">*</span>
              </label>
              <div className="flex gap-2">
                <select
                  id={fid("countryCode")}
                  aria-label="Country code"
                  value={country.dialCode}
                  onChange={(e) => {
                    const match = COUNTRIES.find((c) => c.dialCode === e.target.value);
                    if (match) setCountry(match);
                  }}
                  className="min-h-[44px] w-28 shrink-0 rounded-[var(--radius-xl,0.75rem)] border border-hairline bg-bg px-2.5 text-base font-medium text-ink focus:border-accent focus:outline-none sm:w-auto sm:text-sm"
                >
                  {COUNTRIES.map((c, i) => (
                    <option key={`${c.code}-${i}`} value={c.dialCode}>
                      {c.code} {c.dialCode}
                    </option>
                  ))}
                </select>
                <input
                  id={fid("phone")}
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel-national"
                  required
                  placeholder="98765 43210"
                  value={phone}
                  aria-invalid={Boolean(fieldErrors.phone) || undefined}
                  aria-describedby={fieldErrors.phone ? eid("phone") : undefined}
                  onChange={(e) => setPhone(e.target.value)}
                  className={`min-w-0 ${inputCls}`}
                />
              </div>
              {fieldErrors.phone && (
                <p id={eid("phone")} className="mt-1 text-[11px] text-down">
                  {fieldErrors.phone}
                </p>
              )}
            </div>

            <button type="submit" className="rt-btn min-h-[48px] w-full px-6 py-3 text-base">
              Continue <ArrowRight className="size-4" aria-hidden="true" />
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              onClick={() => setStep(1)}
              className="inline-flex min-h-[36px] items-center gap-1 text-xs font-medium text-mute hover:text-ink"
            >
              <ArrowLeft className="size-3.5" aria-hidden="true" /> Edit {name || "name"} ({country.dialCode} {phone})
            </button>

            <div>
              <label htmlFor={fid("email")} className="mb-1 block text-xs font-semibold text-ink">
                Email Address <span className="text-down" aria-hidden="true">*</span>
              </label>
              <input
                id={fid("email")}
                type="email"
                inputMode="email"
                autoComplete="email"
                required
                placeholder="rahul@gmail.com"
                value={email}
                aria-invalid={Boolean(fieldErrors.email) || undefined}
                aria-describedby={fieldErrors.email ? eid("email") : undefined}
                onChange={(e) => setEmail(e.target.value)}
                className={inputCls}
              />
              {fieldErrors.email && (
                <p id={eid("email")} className="mt-1 text-[11px] text-down">
                  {fieldErrors.email}
                </p>
              )}
            </div>

            <div>
              <label htmlFor={fid("capital")} className="mb-1 block text-xs font-semibold text-ink">
                Capital Range <span className="text-down" aria-hidden="true">*</span>
              </label>
              <select
                id={fid("capital")}
                required
                value={capital}
                aria-invalid={Boolean(fieldErrors.capital) || undefined}
                onChange={(e) => setCapital(e.target.value)}
                className={inputCls}
              >
                <option value="" disabled>
                  Select range
                </option>
                {CAPITAL_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
              {fieldErrors.capital && <p className="mt-1 text-[11px] text-down">{fieldErrors.capital}</p>}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor={fid("age")} className="mb-1 block text-xs font-semibold text-ink">
                  Age <span className="text-down" aria-hidden="true">*</span>
                </label>
                <input
                  id={fid("age")}
                  type="number"
                  inputMode="numeric"
                  min={18}
                  max={80}
                  required
                  value={age}
                  aria-invalid={Boolean(fieldErrors.age) || undefined}
                  onChange={(e) => setAge(e.target.value)}
                  className={inputCls}
                />
                {fieldErrors.age && <p className="mt-1 text-[11px] text-down">{fieldErrors.age}</p>}
              </div>

              <div>
                <label htmlFor={fid("profession")} className="mb-1 block text-xs font-semibold text-ink">
                  Profession <span className="text-down" aria-hidden="true">*</span>
                </label>
                <select
                  id={fid("profession")}
                  required
                  value={profession}
                  aria-invalid={Boolean(fieldErrors.profession) || undefined}
                  onChange={(e) => setProfession(e.target.value)}
                  className={inputCls}
                >
                  <option value="" disabled>
                    Select
                  </option>
                  {PROFESSION_OPTIONS.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
                {fieldErrors.profession && <p className="mt-1 text-[11px] text-down">{fieldErrors.profession}</p>}
              </div>
            </div>

            <div>
              <label htmlFor={fid("country")} className="mb-1 block text-xs font-semibold text-ink">
                Country <span className="text-down" aria-hidden="true">*</span>
              </label>
              <select
                id={fid("country")}
                value={country.name}
                onChange={(e) => {
                  const match = COUNTRIES.find((c) => c.name === e.target.value);
                  if (match) setCountry(match);
                }}
                className={inputCls}
              >
                {COUNTRIES.map((c) => (
                  <option key={c.name} value={c.name}>
                    {c.name} ({c.dialCode})
                  </option>
                ))}
              </select>
            </div>

            <button
              type="submit"
              disabled={isPending}
              className="rt-btn min-h-[48px] w-full px-6 py-3 text-base disabled:opacity-60"
            >
              {isPending ? "Confirming..." : "Get Free Pass"}
            </button>
          </>
        )}

        <p className="flex items-center justify-center gap-1.5 pt-1 text-center text-xs text-mute">
          <Lock className="size-3.5" aria-hidden="true" /> Free Live Session · Instant Confirmation
        </p>
      </form>
    </div>
  );
}
