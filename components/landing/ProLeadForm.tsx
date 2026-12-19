"use client";

import { useEffect, useId, useState, useTransition } from "react";
import { ArrowRight, Check, Lock, Mail, MessageCircle, Phone, Send } from "lucide-react";
import { getArchetypeWidgetBundle } from "@/lib/page-builder/archetype-data";
import type { Archetype, CtaMode } from "@/lib/page-builder/types";
import { CAPITAL_OPTIONS, PROFESSION_OPTIONS, validateLeadClient } from "@/lib/validation/lead-client";
import { COUNTRIES, DIAL_CODE_OPTIONS, dialCodeOf } from "./country-data";
import { Confetti } from "./Confetti";
import { LeadExtraFields, useCountryStates } from "./LeadExtraFields";

interface ProLeadFormProps {
  partnerSlug?: string;
  partnerName?: string;
  telegramLink?: string;
  whatsappLink?: string;
  archetype?: Archetype;
  ctaMode?: CtaMode;
  primaryCta?: string;
  phoneNumber?: string;
  ctaHref?: string;
  className?: string;
}

/**
 * Configurable hero conversion module:
 * - For `webinar` + `ctaMode === "form"`: renders the full 8-field POST /api/leads registration form.
 * - For `email`: renders a single-field email capture card.
 * - For `call`: renders a direct click-to-call dispatch card.
 * - For `button`: renders a clean, focused primary CTA action card.
 */
export function ProLeadForm({
  partnerSlug = "direct",
  telegramLink = "",
  whatsappLink = "",
  archetype = "webinar",
  ctaMode,
  primaryCta,
  phoneNumber,
  ctaHref,
  className = "",
}: ProLeadFormProps) {
  const bundle = getArchetypeWidgetBundle(archetype);
  const resolvedMode: CtaMode =
    ctaMode ?? (archetype === "webinar" ? "form" : bundle.ctaMode);
  const uid = useId();
  const fid = (f: string) => `${uid}-${f}`;
  const eid = (f: string) => `${uid}-${f}-err`;

  const [name, setName] = useState("");
  // WhatsApp prefix is independent of the country of residence (keyed by ISO so +1 US/CA etc. stay distinct).
  const [phoneIso, setPhoneIso] = useState<string>("IN");
  const phoneCountryCode = dialCodeOf(phoneIso);
  const [country, setCountry] = useState<string>(COUNTRIES[0].name);
  const [phone, setPhone] = useState("");
  const { states: stateOptions, loading: statesLoading } = useCountryStates(country);
  const [email, setEmail] = useState("");
  const [capital, setCapital] = useState("");
  const [age, setAge] = useState("");
  const [profession, setProfession] = useState("");
  const [stateName, setStateName] = useState("");
  const [experience, setExperience] = useState("");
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
    "min-h-[44px] w-full rounded-[var(--radius-xl,0.5rem)] border border-hairline-strong bg-bg px-3.5 py-2 text-base text-ink placeholder:text-faint transition-[border-color,box-shadow] duration-200 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20 sm:text-sm";

  if (resolvedMode !== "form" || archetype !== "webinar") {
    const dial = phoneNumber || bundle.form.callNumber;
    const actionLabel = primaryCta || (resolvedMode === "call" ? bundle.form.callLabel : bundle.form.submitLabel);
    const targetHref = ctaHref || (resolvedMode === "call" ? `tel:${dial.replace(/[^\d+]/g, "")}` : bundle.form.ctaHref);

    if (resolvedMode === "email") {
      return (
        <div
          id="lead-form"
          data-solid
          className={`relative scroll-mt-24 overflow-hidden rounded-[var(--radius-2xl,1rem)] border border-hairline-strong bg-card p-5 shadow-[var(--shadow-lg)] sm:p-7 ${className}`.trim()}
        >
          <span className="pro-mono text-[10px] font-semibold uppercase tracking-[0.14em]" style={{ color: "var(--accent-text, var(--accent))" }}>
            {bundle.form.badge}
          </span>
          <h3 className="rt-h mt-1.5 text-xl font-semibold tracking-tight text-ink sm:text-2xl">
            {bundle.form.title}
          </h3>
          <p className="mt-2 text-sm text-mute">{bundle.form.subtitle}</p>
          {isSubmitted ? (
            <div className="mt-5 rounded-xl border border-up/30 bg-up/10 p-4 text-sm font-medium text-ink">
              Confirmed — sent details to <strong className="break-all">{email}</strong>.
            </div>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!email.trim() || !email.includes("@")) {
                  setFormError("Please enter a valid email address.");
                  return;
                }
                setFormError(null);
                setIsSubmitted(true);
              }}
              noValidate
              className="mt-5 space-y-3"
            >
              {formError ? (
                <p role="alert" className="text-xs text-down">
                  {formError}
                </p>
              ) : null}
              <label htmlFor={fid("capture-email")} className="sr-only">
                Work Email
              </label>
              <input
                id={fid("capture-email")}
                type="email"
                required
                placeholder={bundle.form.emailPlaceholder}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={inputCls}
              />
              <button type="submit" className="rt-btn min-h-[48px] w-full px-6 py-3 text-sm font-semibold sm:text-base">
                <Mail className="size-4" aria-hidden="true" />
                {actionLabel}
              </button>
              <p className="pt-1 text-center text-[11px] text-mute">{bundle.form.trustNote}</p>
            </form>
          )}
        </div>
      );
    }

    return (
      <div
        id="lead-form"
        data-solid
        className={`relative scroll-mt-24 overflow-hidden rounded-[var(--radius-2xl,1rem)] border border-hairline-strong bg-card p-5 shadow-[var(--shadow-lg)] sm:p-7 ${className}`.trim()}
      >
        <span className="pro-mono text-[10px] font-semibold uppercase tracking-[0.14em]" style={{ color: "var(--accent-text, var(--accent))" }}>
          {bundle.form.badge}
        </span>
        <h3 className="rt-h mt-1.5 text-xl font-semibold tracking-tight text-ink sm:text-2xl">
          {bundle.form.title}
        </h3>
        <p className="mt-2 text-sm text-mute">{bundle.form.subtitle}</p>
        <div className="mt-5 space-y-3">
          <a
            href={targetHref}
            className="rt-btn min-h-[48px] w-full px-6 py-3 text-center text-sm font-semibold sm:text-base"
          >
            {resolvedMode === "call" ? (
              <Phone className="size-4" aria-hidden="true" />
            ) : (
              <ArrowRight className="size-4" aria-hidden="true" />
            )}
            {actionLabel}
          </a>
          <p className="text-center text-[11px] text-mute">{resolvedMode === "call" ? dial : bundle.form.trustNote}</p>
        </div>
      </div>
    );
  }

  const clearFieldError = (field: string) => {
    if (fieldErrors[field]) {
      setFieldErrors((prev) => ({ ...prev, [field]: "" }));
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setFieldErrors({});

    if (statesLoading) {
      setFormError("Loading states for the selected country. Please wait a moment.");
      return;
    }

    const parsed = validateLeadClient(
      {
        name: name.trim(),
        countryCode: phoneCountryCode,
        phone: phone.trim(),
        capital,
        email: email.trim().toLowerCase(),
        age: parseInt(age, 10),
        profession,
        country,
        state: stateName,
        experience,
        hp_company: honeypot,
        ...tracking,
      },
      { availableStates: stateOptions }
    );

    if (!parsed.ok) {
      setFieldErrors(parsed.fieldErrors);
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
          <h3 className="rt-h mt-4 text-2xl font-semibold text-ink">You&apos;re Registered, {name.split(" ")[0]}!</h3>
          <p className="mt-2 text-sm text-mute">
            Your joining pass has been sent to{" "}
            <strong className="text-ink">
              {phoneCountryCode} {phone}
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
      className={`relative scroll-mt-24 overflow-hidden rounded-[var(--radius-2xl,1rem)] border border-hairline-strong bg-card p-5 shadow-[var(--shadow-lg)] sm:p-7 ${className}`.trim()}
    >
      <div className="mb-5 border-b border-hairline pb-4">
        <div className="flex items-center justify-between gap-2">
          <span className="pro-mono text-[10px] font-semibold uppercase tracking-[0.14em]" style={{ color: "var(--accent-text, var(--accent))" }}>
            01 · FREE PASS · LIVE WEBINAR
          </span>
          <span className="inline-flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-wider text-mute">
            <span className="size-1.5 rounded-full bg-up" aria-hidden="true" /> Open
          </span>
        </div>
        <h3 className="rt-h mt-1.5 text-xl font-semibold tracking-tight text-ink sm:text-2xl">
          Reserve Your Free Seat
        </h3>
      </div>

      {formError && (
        <div role="alert" aria-live="polite" className="mb-4 rounded-lg border border-down/25 bg-down/10 p-3 text-xs text-down">
          {formError}
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-3.5">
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

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <div>
            <label htmlFor={fid("name")} className="mb-1 block text-xs font-semibold text-ink">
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
              onChange={(e) => {
                setName(e.target.value);
                clearFieldError("name");
              }}
              className={inputCls}
            />
            {fieldErrors.name && (
              <p id={eid("name")} className="mt-1 text-[11px] text-down">
                {fieldErrors.name}
              </p>
            )}
          </div>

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
              onChange={(e) => {
                setEmail(e.target.value);
                clearFieldError("email");
              }}
              className={inputCls}
            />
            {fieldErrors.email && (
              <p id={eid("email")} className="mt-1 text-[11px] text-down">
                {fieldErrors.email}
              </p>
            )}
          </div>
        </div>

        <div>
          <label htmlFor={fid("phone")} className="mb-1 block text-xs font-semibold text-ink">
            WhatsApp Number <span className="font-normal text-mute">(for Zoom link)</span>{" "}
            <span className="text-down" aria-hidden="true">*</span>
          </label>
          <div className="flex gap-2">
            <select
              id={fid("countryCode")}
              aria-label="WhatsApp country code"
              value={phoneIso}
              onChange={(e) => setPhoneIso(e.target.value)}
              className="min-h-[44px] w-28 shrink-0 rounded-[var(--radius-xl,0.5rem)] border border-hairline-strong bg-bg px-2.5 text-base font-medium text-ink focus:border-accent focus:outline-none sm:w-auto sm:text-sm"
            >
              {DIAL_CODE_OPTIONS.map((c) => (
                <option key={c.code} value={c.code}>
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
              onChange={(e) => {
                setPhone(e.target.value);
                clearFieldError("phone");
              }}
              className={`min-w-0 ${inputCls}`}
            />
          </div>
          {fieldErrors.phone && (
            <p id={eid("phone")} className="mt-1 text-[11px] text-down">
              {fieldErrors.phone}
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <div>
            <label htmlFor={fid("capital")} className="mb-1 block text-xs font-semibold text-ink">
              Capital Range <span className="text-down" aria-hidden="true">*</span>
            </label>
            <select
              id={fid("capital")}
              required
              value={capital}
              aria-invalid={Boolean(fieldErrors.capital) || undefined}
              aria-describedby={fieldErrors.capital ? eid("capital") : undefined}
              onChange={(e) => {
                setCapital(e.target.value);
                clearFieldError("capital");
              }}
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
            {fieldErrors.capital && (
              <p id={eid("capital")} className="mt-1 text-[11px] text-down">
                {fieldErrors.capital}
              </p>
            )}
          </div>

          <div>
            <label htmlFor={fid("country")} className="mb-1 block text-xs font-semibold text-ink">
              Country <span className="text-down" aria-hidden="true">*</span>
            </label>
            <select
              id={fid("country")}
              value={country}
              onChange={(e) => {
                setCountry(e.target.value);
                setStateName("");
                clearFieldError("state");
              }}
              className={inputCls}
            >
              {COUNTRIES.map((c) => (
                <option key={c.name} value={c.name}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3.5">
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
              placeholder="24"
              value={age}
              aria-invalid={Boolean(fieldErrors.age) || undefined}
              aria-describedby={fieldErrors.age ? eid("age") : undefined}
              onChange={(e) => {
                setAge(e.target.value);
                clearFieldError("age");
              }}
              className={inputCls}
            />
            {fieldErrors.age && (
              <p id={eid("age")} className="mt-1 text-[11px] text-down">
                {fieldErrors.age}
              </p>
            )}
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
              aria-describedby={fieldErrors.profession ? eid("profession") : undefined}
              onChange={(e) => {
                setProfession(e.target.value);
                clearFieldError("profession");
              }}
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
            {fieldErrors.profession && (
              <p id={eid("profession")} className="mt-1 text-[11px] text-down">
                {fieldErrors.profession}
              </p>
            )}
          </div>
        </div>

        <LeadExtraFields
          states={stateOptions}
          loadingStates={statesLoading}
          state={stateName}
          experience={experience}
          stateId={fid("state")}
          stateErrorId={eid("state")}
          onState={(v) => {
            setStateName(v);
            clearFieldError("state");
          }}
          onExperience={(v) => {
            setExperience(v);
            clearFieldError("experience");
          }}
          errors={fieldErrors}
          controlClass={inputCls}
        />

        <button
          type="submit"
          disabled={isPending}
          className="rt-btn min-h-[48px] w-full px-6 py-3 text-sm font-semibold tracking-tight disabled:opacity-60 sm:text-base"
        >
          {isPending ? (
            "Confirming..."
          ) : (
            <>
              Get Free Pass <ArrowRight className="size-4" aria-hidden="true" />
            </>
          )}
        </button>

        <p className="flex items-center justify-center gap-1.5 pt-1 text-center text-[11px] text-mute">
          <Lock className="size-3" aria-hidden="true" /> Free Live Session · Instant Confirmation
        </p>
      </form>
    </div>
  );
}
