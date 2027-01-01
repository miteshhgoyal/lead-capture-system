"use client";

import { LogoStylePicker } from "@/components/ui/LogoStylePicker";
import { PAGE_STYLE_OPTIONS, type PageStyle } from "@/lib/page-style";
import { COLOR_MODE_OPTIONS, type ColorMode } from "@/lib/color-mode";
import { PROFILE_IMAGE, type LogoStyle } from "@/lib/logo-style";
import { useEffect, useRef, useState, useTransition, type ChangeEvent, type FormEvent } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Check, ImagePlus, Loader2, Zap } from "lucide-react";
import { Button, Field, Input, Textarea } from "@/components/admin/AdminPrimitives";
import { slugify } from "@/lib/validation/partner";
import { newChannelToken } from "@/lib/channel-token";
import { getReadableTextColor } from "@/lib/theme-utils";
import { PhoneInput } from "@/components/partner/ContactFields";
import { partnerSignupAction } from "./signup-action";

const PRESETS = ["#3b36e0", "#0ea5e9", "#10b981", "#0d9488", "#ef4444", "#ec4899", "#8b5cf6", "#0f172a"];

/** What the live preview on /join shows. */
export interface SignupDraft { name: string; slug: string; tagline: string; logoUrl: string; logoStyle: LogoStyle; primaryColor: string; pageStyle: PageStyle; colorMode: ColorMode; hasChannel: boolean; step: number }

type SlugState = "idle" | "checking" | "ok" | "taken";

const STEPS = ["Account", "Telegram", "Page", "Design"] as const;
/** Remembers the channel token, so a reload finishes the same channel instead of making another. */
const TOKEN_KEY = "fcl-signup-channel";

function channelToken(): string {
  let token = "";
  try {
    token = sessionStorage.getItem(TOKEN_KEY) ?? "";
  } catch {
    /* private mode */
  }
  if (!token) {
    token = newChannelToken();
    try {
      sessionStorage.setItem(TOKEN_KEY, token);
    } catch {
      /* private mode */
    }
  }
  return token;
}

function RadioCards<T extends string>({ legend, name, value, onChange, options }: { legend: string; name: string; value: T; onChange: (v: T) => void; options: readonly { value: T; label: string; hint: string }[] }) {
  return (
    <fieldset className="space-y-2">
      <legend className="mb-2 text-xs font-medium text-ink">{legend}</legend>
      {options.map((o) => (
        <label key={o.value} className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 transition-colors ${value === o.value ? "border-accent bg-accent/5" : "border-hairline bg-bg hover:border-hairline-strong"}`}>
          <input type="radio" name={name} value={o.value} checked={value === o.value} onChange={() => onChange(o.value)} className="mt-0.5 size-4 shrink-0 accent-[var(--accent)]" />
          <span className="min-w-0">
            <span className="block text-sm font-semibold text-ink">{o.label}</span>
            <span className="block text-xs text-mute">{o.hint}</span>
          </span>
        </label>
      ))}
    </fieldset>
  );
}

/**
 * Partner sign-up in four steps: account, Telegram channel, page branding, design.
 * Used on /join. On success the partner is signed in and sent to the portal.
 * `suggestedName` fills the name until the visitor types their own here.
 */
export function PartnerSignupForm({ suggestedName = "", onDraft, bare = false }: { suggestedName?: string; onDraft?: (d: SignupDraft) => void; bare?: boolean }) {
  const [typedName, setName] = useState<string | null>(null);
  const name = typedName ?? suggestedName;
  const [password, setPassword] = useState("");
  const [email, setEmail] = useState("");
  const [phoneCountryCode, setPhoneCountryCode] = useState("+91");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [telegramLink, setTelegramLink] = useState("");
  const [whatsappGroupLink, setWhatsappGroupLink] = useState("");

  const [typedSlug, setSlug] = useState<string | null>(null);
  const slug = typedSlug ?? slugify(name);
  const [slugState, setSlugState] = useState<SlugState>("idle");
  const [slugReason, setSlugReason] = useState("");
  const [tagline, setTagline] = useState("");
  const [mentorBio, setMentorBio] = useState("");
  const [logoUrl, setLogoUrl] = useState("");
  const [logoStyle, setLogoStyle] = useState<LogoStyle>("logo");
  const [primaryColor, setPrimaryColor] = useState("#3b36e0");
  const [pageStyle, setPageStyle] = useState<PageStyle>("full");
  const [colorMode, setColorMode] = useState<ColorMode>("auto");

  const [step, setStep] = useState(0);
  /** Highest step reached: the tabs up to it can be opened again. */
  const [reached, setReached] = useState(0);
  const movedAt = useRef(0);
  const [made, setMade] = useState<{ token: string; link: string; title: string } | null>(null);
  const [making, setMaking] = useState(false);
  const [channelError, setChannelError] = useState("");

  const [hp, setHp] = useState("");
  const [uploading, setUploading] = useState(false);
  const [busy, startSubmit] = useTransition();
  const [error, setError] = useState("");

  const hasChannel = /^https?:\/\/\S+/i.test(telegramLink.trim());
  useEffect(() => {
    onDraft?.({ name, slug, tagline, logoUrl, logoStyle, primaryColor, pageStyle, colorMode, hasChannel, step });
  }, [onDraft, name, slug, tagline, logoUrl, logoStyle, primaryColor, pageStyle, colorMode, hasChannel, step]);

  // Live availability check for the page link, from the step before it is shown
  const checkSlug = step > 0 && slug.length > 1;
  useEffect(() => {
    if (!checkSlug) {
      setSlugState("idle");
      return;
    }
    setSlugState("checking");
    const t = setTimeout(async () => {
      try {
        const res = await fetch(`/api/partners/check-slug?slug=${encodeURIComponent(slug)}`);
        const data = (await res.json()) as { available?: boolean; reason?: string };
        setSlugState(data.available ? "ok" : "taken");
        setSlugReason(data.reason ?? "");
      } catch {
        setSlugState("idle");
      }
    }, 350);
    return () => clearTimeout(t);
  }, [slug, checkSlug]);

  const onLogo = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) return setError("Logo must be under 2 MB.");
    setUploading(true);
    setError("");
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/partners/upload", { method: "POST", body: fd });
      const data = (await res.json()) as { ok?: boolean; url?: string; error?: string };
      if (res.ok && data.ok && data.url) setLogoUrl(data.url);
      else setError(data.error ?? "Logo upload failed.");
    } catch {
      setError("Network error while uploading.");
    } finally {
      setUploading(false);
    }
  };

  const createChannel = async () => {
    setChannelError("");
    setMaking(true);
    try {
      const token = channelToken();
      const res = await fetch("/api/partners/channel", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, name, email: email.trim() }),
      });
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; link?: string; title?: string; error?: string };
      if (res.ok && data.ok && data.link) {
        setMade({ token, link: data.link, title: data.title ?? name });
        setTelegramLink(data.link);
      } else setChannelError(data.error ?? "Could not create the channel. Paste your own channel link instead.");
    } catch {
      setChannelError("Network error. Please try again.");
    } finally {
      setMaking(false);
    }
  };

  const goTo = (next: number) => {
    setError("");
    setStep(next);
    setReached((r) => Math.max(r, next));
  };

  /** What is wrong on this step, beyond what the browser already checks on its fields. */
  const problem = (at: number): string => {
    if (at === 0) {
      if (name.trim().length < 2) return "Enter your name.";
      if (!/^\S+@\S+\.\S+$/.test(email.trim())) return "Enter a valid email address.";
      if (password.length < 8) return "Password must be at least 8 characters.";
      if (!/^\d{6,14}$/.test(phoneNumber.replace(/[\s-]/g, ""))) return "Enter a valid phone number (without the country code).";
    }
    if (at === 1 && !/^https?:\/\/\S+/i.test(telegramLink.trim())) return "Create a channel or paste your Telegram channel link.";
    if (at === 2) {
      if (slug.length < 2) return "Pick your page link.";
      if (slugState === "taken") return slugReason || "That link is taken. Pick another.";
    }
    return "";
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    // A double click on "Next" must not press "Create my page" on the step it just opened.
    if (e.timeStamp - movedAt.current < 400 || making) return;
    setError("");
    for (let i = 0; i <= step; i++) {
      const wrong = problem(i);
      if (!wrong) continue;
      if (i !== step) goTo(i);
      return setError(wrong);
    }
    if (step < STEPS.length - 1) {
      movedAt.current = e.timeStamp;
      return goTo(step + 1);
    }
    const normalizedEmail = email.trim().toLowerCase();
    startSubmit(async () => {
      try {
        // Server Action: creates the partner, sets the session and redirects to the portal in one response.
        const res = await partnerSignupAction({ name, slug, loginId: normalizedEmail, password, email: normalizedEmail, phoneCountryCode, phoneNumber, telegramLink, channelToken: made?.link === telegramLink ? made.token : undefined, whatsappGroupLink, tagline, mentorBio, logoUrl, logoStyle, primaryColor, pageStyle, colorMode, hp_company: hp });
        if (res?.error) setError(res.error);
      } catch (err) {
        // redirect() is delivered as a navigation, not an error; anything else is a real failure.
        if (err && typeof err === "object" && "digest" in err && String((err as { digest?: unknown }).digest).startsWith("NEXT_REDIRECT")) throw err;
        setError("Network error. Please try again.");
      }
    });
  };

  const ink = getReadableTextColor(primaryColor);

  return (
    <div id="lead-form" data-solid className="scroll-mt-24 rounded-3xl border border-hairline bg-card p-6 shadow-xl sm:p-7">
      {!bare && <div className="mb-5">
        <h2 className="text-xl font-bold tracking-tight text-ink">Become a partner</h2>
        <p className="mt-1 text-sm text-mute">Free. Your page goes live the moment you finish.</p>
      </div>}

      <ol className="mb-5 grid grid-cols-4 gap-2">
        {STEPS.map((label, i) => (
          <li key={label}>
            <button
              type="button"
              onClick={() => goTo(i)}
              disabled={i > reached || busy}
              aria-current={i === step ? "step" : undefined}
              className={`w-full border-t-2 pt-2 text-left text-xs font-semibold transition-colors disabled:cursor-default ${i === step ? "border-accent text-ink" : i <= reached ? "border-accent/40 text-mute hover:text-ink" : "border-hairline text-faint"}`}
            >
              <span className="block text-[10px] font-medium text-faint">Step {i + 1}</span>
              {label}
            </button>
          </li>
        ))}
      </ol>

      <form onSubmit={submit} className="space-y-4">
      {step === 0 && (
        <>
          <Field label="Your / brand name" required>
            <Input value={name} onChange={(e) => setName(e.target.value)} required maxLength={100} placeholder="Rahul Trading Academy" autoComplete="organization" />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Email (Login ID)" required hint="Used to sign in">
              <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required maxLength={200} autoComplete="email" placeholder="you@email.com" />
            </Field>
            <Field label="Password" required>
              <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={8} autoComplete="new-password" placeholder="8+ characters" />
            </Field>
          </div>
          <Field label="Official phone" required>
            <PhoneInput code={phoneCountryCode} number={phoneNumber} onCode={setPhoneCountryCode} onNumber={setPhoneNumber} required />
          </Field>
        </>
      )}
      {step === 1 && (
        <>
          <div className="space-y-3 rounded-2xl border border-hairline bg-bg p-4">
            <div>
              <p className="text-sm font-semibold text-ink">No channel yet?</p>
              <p className="text-xs text-mute">We set one up in your name, with our posting bot already added. We own the channel; you get an admin invite link as soon as your page is created.</p>
            </div>
            {made && made.link === telegramLink ? (
              <p role="status" className="flex flex-wrap items-center gap-2 text-sm text-ink">
                <Check className="size-4 text-accent" aria-hidden />
                <span className="font-semibold">{made.title}</span> is ready.
                <a href={made.link} target="_blank" rel="noreferrer" className="font-semibold text-accent underline">Open it</a>
              </p>
            ) : (
              <Button type="button" onClick={createChannel} disabled={making} className="w-full justify-center bg-accent py-2.5 font-semibold text-accent-ink">
                {making ? <><Loader2 className="size-4 animate-spin" aria-hidden /> Creating your channel…</> : <><Zap className="size-4" aria-hidden /> Create my channel instantly</>}
              </Button>
            )}
            {channelError && <p role="alert" className="text-xs font-medium text-down">{channelError}</p>}
          </div>
          <Field label="Telegram channel link" required hint="Leads join it after signing up">
            <Input type="url" value={telegramLink} onChange={(e) => setTelegramLink(e.target.value)} required placeholder="Or paste yours: https://t.me/yourchannel" />
          </Field>
          <Field label="WhatsApp group link">
            <Input type="url" value={whatsappGroupLink} onChange={(e) => setWhatsappGroupLink(e.target.value)} placeholder="https://chat.whatsapp.com/…" />
          </Field>
        </>
      )}
      {step === 2 && (
        <>
          <Field
            label="Your page link"
            required
            error={slugState === "taken" ? slugReason || "That link is taken." : undefined}
            hint={slugState === "ok" ? `Available: /${slug}` : slugState === "checking" ? "Checking…" : "Letters, numbers and hyphens"}
          >
            <Input value={slug} onChange={(e) => { setSlug(slugify(e.target.value)); }} required maxLength={50} placeholder="rahul-trading" />
          </Field>
          <Field label="Tagline"><Input value={tagline} onChange={(e) => setTagline(e.target.value)} maxLength={200} placeholder="Learn price action live, for free" /></Field>
          <Field label="About you"><Textarea value={mentorBio} onChange={(e) => setMentorBio(e.target.value)} rows={2} maxLength={1000} /></Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-3">
            <Field label="Logo or profile picture" hint="PNG, JPG, WebP, SVG · 2 MB">
              <label className="flex h-20 cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-hairline-strong bg-bg text-sm text-mute hover:border-accent">
                {logoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={logoUrl} alt="Logo preview" className={logoStyle === "profile" ? `size-16 ${PROFILE_IMAGE}` : "max-h-16 max-w-[80%] object-contain"} />
                ) : uploading ? (
                  <Loader2 className="size-5 animate-spin" aria-hidden />
                ) : (
                  <span className="inline-flex items-center gap-2"><ImagePlus className="size-5" aria-hidden /> Upload logo</span>
                )}
                <input type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" onChange={onLogo} className="sr-only" />
              </label>
            </Field>
            <LogoStylePicker value={logoStyle} onChange={setLogoStyle} />
            </div>
            <Field label="Brand colour">
              <div className="flex flex-wrap items-center gap-2">
                {PRESETS.map((c) => (
                  <button key={c} type="button" aria-label={`Use colour ${c}`} onClick={() => setPrimaryColor(c)} className={`size-7 rounded-full border-2 ${primaryColor === c ? "border-ink" : "border-transparent"}`} style={{ backgroundColor: c }} />
                ))}
                <input type="color" value={primaryColor} onChange={(e) => setPrimaryColor(e.target.value)} aria-label="Custom colour" className="size-7 cursor-pointer rounded-full border border-hairline bg-transparent p-0" />
              </div>
            </Field>
          </div>
        </>
      )}
      {step === 3 && (
        <>
          <RadioCards<PageStyle> legend="Page type" name="pageStyle" value={pageStyle} onChange={setPageStyle} options={PAGE_STYLE_OPTIONS} />
          <RadioCards<ColorMode> legend="Page theme" name="colorMode" value={colorMode} onChange={setColorMode} options={COLOR_MODE_OPTIONS} />
          <div className="flex items-center gap-3 rounded-2xl border border-hairline bg-bg p-3">
            {logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={logoUrl} alt="" className={logoStyle === "profile" ? `size-10 border border-hairline ${PROFILE_IMAGE}` : "size-10 rounded-lg border border-hairline bg-card object-contain p-0.5"} />
            ) : (
              <div className="flex size-10 items-center justify-center rounded-lg text-base font-bold" style={{ backgroundColor: primaryColor, color: ink }}>{(name || "?").slice(0, 1).toUpperCase()}</div>
            )}
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm font-semibold text-ink">{name || "Your name"}</div>
              <div className="truncate text-xs text-mute">{tagline || "Your tagline"}</div>
            </div>
            <span className="rounded-lg px-3 py-1.5 text-xs font-bold" style={{ backgroundColor: primaryColor, color: ink }}>Get Free Pass</span>
          </div>
        </>
      )}

        <input type="text" tabIndex={-1} autoComplete="off" value={hp} onChange={(e) => setHp(e.target.value)} className="absolute -left-[9999px] h-0 w-0 opacity-0" aria-hidden />

        {error && <div role="alert" className="rounded-xl border border-down/30 bg-down/10 p-3 text-sm font-medium text-down">{error}</div>}

        <div className="flex gap-3">
          {step > 0 && (
            <Button type="button" variant="secondary" onClick={() => goTo(step - 1)} disabled={busy} className="py-3">
              <ArrowLeft className="size-4" aria-hidden /> Back
            </Button>
          )}
          <Button type="submit" disabled={busy || uploading || making || (step >= 2 && slugState === "taken")} className="flex-1 justify-center bg-accent py-3 font-semibold text-accent-ink">
            {step < STEPS.length - 1 ? (
              <>Next: {STEPS[step + 1]} <ArrowRight className="size-4" aria-hidden /></>
            ) : busy ? (
              "Creating your page…"
            ) : (
              <><Check className="size-4" aria-hidden /> Create my page</>
            )}
          </Button>
        </div>
      </form>

      <p className="mt-5 text-center text-sm text-mute">
        Already a partner? <Link href="/partner/login" className="font-semibold text-accent">Sign in</Link>
      </p>
    </div>
  );
}
