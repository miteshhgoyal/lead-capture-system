"use client";

import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, BadgeCheck, Building2, Check, ChevronDown, ExternalLink, Megaphone, Phone, Send, Wallet } from "lucide-react";
import { Badge, Button, Card, Field, Input } from "@/components/admin/AdminPrimitives";
import { useToast } from "@/components/admin/Toast";
import { ChannelConnect } from "@/components/partner/ChannelConnect";
import { PhoneInput, isValidMobile } from "@/components/partner/ContactFields";
import type { OnboardingData, StepState } from "@/lib/onboarding";

const fmt = (iso: string) => new Date(iso).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
const ORDER = ["contact", "telegram", "bynix", "club", "leads"] as const;
type StepKey = (typeof ORDER)[number];

/**
 * Setup checklist at the top of the partner dashboard. The open step always follows progress:
 * when a step completes (data refreshes from the server), the next unfinished step opens by itself.
 */
export function OnboardingCard({ data, slug }: { data: OnboardingData; slug: string }) {
  const current: StepKey | null = ORDER.find((k) => data.steps[k] !== "done") ?? null;
  const [open, setOpen] = useState(!data.complete);
  const [openStep, setOpenStep] = useState<StepKey | null>(current);

  // Auto-advance: whenever the first unfinished step changes, open it.
  const [lastCurrent, setLastCurrent] = useState(current);
  if (lastCurrent !== current) {
    setLastCurrent(current);
    setOpenStep(current);
    if (!current) setOpen(false);
  }

  const pct = Math.round((data.doneCount / data.total) * 100);
  const toggle = (k: StepKey) => setOpenStep((s) => (s === k ? null : k));
  const step = (k: StepKey) => ({ state: data.steps[k], open: openStep === k, onToggle: () => toggle(k) });

  return (
    <Card className="space-y-5 p-5 sm:p-6">
      <button type="button" onClick={() => setOpen((v) => !v)} className="flex w-full items-start justify-between gap-3 text-left" aria-expanded={open}>
        <div className="min-w-0">
          <p className="text-label font-semibold uppercase tracking-wider text-mute">Getting started</p>
          <h2 className="mt-1 text-lg font-semibold text-ink">
            {data.complete ? "You're all set up" : `Finish your setup · ${data.doneCount} of ${data.total} done`}
          </h2>
        </div>
        <ChevronDown className={`mt-1 size-5 shrink-0 text-mute transition-transform ${open ? "rotate-180" : ""}`} aria-hidden />
      </button>
      <div className="h-2 overflow-hidden rounded-full bg-hairline" aria-hidden>
        <div className="h-full rounded-full bg-gradient-to-r from-accent to-accent-2 transition-all duration-500" style={{ width: `${pct}%` }} />
      </div>

      {open && (
        <ol className="space-y-3">
          <Step n={1} icon={<Phone className="size-4" aria-hidden />} title="Your contact details" {...step("contact")}
            summary={data.steps.contact === "done" ? `${data.contact.phoneCountryCode} ${data.contact.phoneNumber} · ${data.contact.email}` : "Official phone and email, used to open your accounts."}>
            <ContactForm initial={data.contact} done={data.steps.contact === "done"} clubOpen={data.club.status === "opened"} />
          </Step>

          <Step n={2} icon={<Send className="size-4" aria-hidden />} title="Connect your Telegram channel" {...step("telegram")}
            summary={
              data.telegram.primary
                ? `${data.telegram.primary.title}${data.telegram.primary.username ? ` (@${data.telegram.primary.username})` : ""} · connected ${fmt(data.telegram.primary.connectedAt)}`
                : "Add our bot to the channel your landing page links to."
            }>
            <TelegramStep t={data.telegram} />
          </Step>

          <Step n={3} icon={<Wallet className="size-4" aria-hidden />} title="Create your Bynix account" {...step("bynix")}
            summary={
              data.steps.bynix === "done"
                ? `Done${data.bynix.openedAt ? ` · ${fmt(data.bynix.openedAt)}` : ""}`
                : data.steps.bynix === "in_progress"
                  ? "Sign-up opened. Confirm once your account exists."
                  : "Sign up on Bynix through our link."
            }>
            <BynixStep status={data.bynix.status} />
          </Step>

          <Step n={4} icon={<Building2 className="size-4" aria-hidden />} title="Open your club account" {...step("club")}
            summary={
              data.steps.club === "done"
                ? `Opened${data.club.accountId ? ` · ID ${data.club.accountId}` : ""}${data.club.openedAt ? ` · ${fmt(data.club.openedAt)}` : ""}`
                : data.club.status === "failed"
                  ? "Last attempt failed. Try again."
                  : "One click, using your saved details."
            }>
            <ClubStep club={data.club} contactDone={data.steps.contact === "done"} onEditContact={() => setOpenStep("contact")} />
          </Step>

          <Step n={5} icon={<Megaphone className="size-4" aria-hidden />} title="Collect leads with your content" {...step("leads")}
            summary={data.leads.total > 0 ? `${data.leads.total.toLocaleString()} leads so far` : "Share your landing page link in your posts, reels and videos."}>
            <LeadsStep slug={slug} />
          </Step>
        </ol>
      )}
    </Card>
  );
}

function Step({
  n,
  icon,
  title,
  state,
  summary,
  open,
  onToggle,
  children,
}: {
  n: number;
  icon: ReactNode;
  title: string;
  state: StepState;
  summary: string;
  open: boolean;
  onToggle: () => void;
  children: ReactNode;
}) {
  return (
    <li className={`rounded-xl border transition-colors ${state === "done" ? "border-up/30 bg-up/5" : open ? "border-accent/40" : "border-hairline"}`}>
      <button type="button" onClick={onToggle} className="flex w-full items-center gap-3 px-4 py-3 text-left" aria-expanded={open}>
        <span
          className={`flex size-8 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
            state === "done" ? "bg-up text-white" : state === "in_progress" ? "bg-[#f2b33d] text-black" : "bg-accent/15 text-accent"
          }`}
        >
          {state === "done" ? <Check className="size-4" aria-hidden /> : n}
        </span>
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-2 font-semibold text-ink">
            <span className="text-mute">{icon}</span>
            {title}
            {state === "in_progress" && <Badge variant="gold">In progress</Badge>}
          </p>
          <p className="truncate text-meta text-mute">{summary}</p>
        </div>
        <ChevronDown className={`size-4 shrink-0 text-mute transition-transform ${open ? "rotate-180" : ""}`} aria-hidden />
      </button>
      {open && <div className="border-t border-hairline px-4 py-4">{children}</div>}
    </li>
  );
}

function ContactForm({ initial, done, clubOpen }: { initial: OnboardingData["contact"]; done: boolean; clubOpen: boolean }) {
  const router = useRouter();
  const { showToast } = useToast();
  const [email, setEmail] = useState(initial.email);
  const [code, setCode] = useState(initial.phoneCountryCode || "+91");
  const [number, setNumber] = useState(initial.phoneNumber);
  const [busy, setBusy] = useState(false);

  // Server values win after a refresh (e.g. saved from Settings in another tab).
  useEffect(() => {
    setEmail(initial.email);
    setCode(initial.phoneCountryCode || "+91");
    setNumber(initial.phoneNumber);
  }, [initial.email, initial.phoneCountryCode, initial.phoneNumber]);

  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (!isValidMobile(code, number)) return showToast("Enter a valid mobile number first.", "error");
    setBusy(true);
    try {
      const res = await fetch("/api/partner/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, phoneCountryCode: code, phoneNumber: number }),
      });
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string; clubSynced?: boolean; partner?: { email: string; phoneNumber: string } };
      if (res.ok && data.ok && data.partner?.email && data.partner.phoneNumber) {
        showToast(data.clubSynced ? "Saved. Your club account login now uses these details." : "Contact details saved.", "success");
        router.refresh();
      } else showToast(data.error ?? "Your details could not be saved. Please try again.", "error");
    } catch {
      showToast("Network error. Please try again.", "error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={save} className="grid gap-4 sm:grid-cols-2">
      <Field label="Official phone number" required>
        <PhoneInput code={code} number={number} onCode={setCode} onNumber={setNumber} required />
      </Field>
      <Field label="Official email" required>
        <Input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" placeholder="you@example.com" />
      </Field>
      {clubOpen && (
        <p className="text-meta text-mute sm:col-span-2">
          Your club account signs in with this phone. Changing it moves the login to the new number and signs out the old one.
        </p>
      )}
      <div className="sm:col-span-2">
        <Button type="submit" loading={busy}>{done ? "Save changes" : "Save and continue"}</Button>
      </div>
    </form>
  );
}

function TelegramStep({ t }: { t: OnboardingData["telegram"] }) {
  return (
    <div className="space-y-3 text-cell">
      <p className="text-mute">
        Your landing page sends leads to{" "}
        <a href={t.landingLink} target="_blank" rel="noreferrer" className="break-all font-medium text-accent">
          {t.expectedUsername ? `@${t.expectedUsername}` : t.landingLink}
        </a>
        . Tap Connect, choose that channel in Telegram and add the bot as admin. Company messages are then posted there in your name.
      </p>
      {t.linkKind === "unknown" && (
        <p className="flex items-start gap-2 text-meta text-down">
          <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
          Your landing page Telegram link doesn&apos;t look like a channel link (https://t.me/yourchannel). Fix it on My Page first.
        </p>
      )}
      {t.mismatch && t.primary && (
        <p className="flex items-start gap-2 text-meta text-down">
          <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
          Connected @{t.primary.username}, but your landing page now links to @{t.expectedUsername}. Connect @{t.expectedUsername}.
        </p>
      )}
      {t.primary && !t.mismatch ? (
        <p className="flex items-center gap-2 font-medium text-up">
          <BadgeCheck className="size-4" aria-hidden /> {t.primary.title} is connected.
          {t.extraChannels > 0 && <span className="font-normal text-mute">+{t.extraChannels} more</span>}
        </p>
      ) : (
        <ChannelConnect kind="primary" />
      )}
    </div>
  );
}

function BynixStep({ status }: { status: string }) {
  const router = useRouter();
  const { showToast } = useToast();
  const [busy, setBusy] = useState<"" | "open" | "confirm" | "reset">("");

  const call = async (action: "open" | "confirm" | "reset") => {
    setBusy(action);
    const tab = action === "open" ? window.open("", "_blank") : null;
    try {
      const res = await fetch("/api/partner/onboarding/bynix", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string; url?: string };
      if (!res.ok || !data.ok) {
        tab?.close();
        return showToast(data.error ?? "Something went wrong.", "error");
      }
      if (action === "open" && data.url) {
        if (tab) {
          tab.opener = null;
          tab.location.href = data.url;
        } else window.location.href = data.url;
      } else tab?.close();
      if (action === "confirm") showToast("Bynix account marked as created.", "success");
      router.refresh();
    } catch {
      tab?.close();
      showToast("Network error. Please try again.", "error");
    } finally {
      setBusy("");
    }
  };

  if (status === "opened") {
    return (
      <div className="flex flex-wrap items-center justify-between gap-3 text-cell">
        <p className="flex items-center gap-2 font-medium text-up"><BadgeCheck className="size-4" aria-hidden /> Your Bynix account is created.</p>
        <button type="button" onClick={() => call("reset")} disabled={!!busy} className="text-meta text-mute underline hover:text-ink">Undo</button>
      </div>
    );
  }
  return (
    <div className="space-y-3 text-cell">
      <p className="text-mute">
        Sign up on Bynix through our link. Afterwards, add your own Bynix referral link in{" "}
        <a href="/partner/portal/account" className="font-medium text-accent">Settings</a>.
      </p>
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => call("open")} loading={busy === "open"} disabled={!!busy} icon={<ExternalLink className="size-4" aria-hidden />}>
          Create Bynix account
        </Button>
        {status === "redirected" && (
          <Button variant="secondary" onClick={() => call("confirm")} loading={busy === "confirm"} disabled={!!busy} icon={<Check className="size-4" aria-hidden />}>
            I&apos;ve created my account
          </Button>
        )}
      </div>
    </div>
  );
}

function ClubStep({ club, contactDone, onEditContact }: { club: OnboardingData["club"]; contactDone: boolean; onEditContact: () => void }) {
  const router = useRouter();
  const { showToast } = useToast();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const open = async () => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/partner/onboarding/club", { method: "POST" });
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string; accountId?: string | null };
      if (res.ok && data.ok) {
        showToast(data.accountId ? `Club account opened (ID ${data.accountId}).` : "Club account opened.", "success");
      } else {
        setError(data.error ?? "Could not open your club account.");
      }
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  if (club.status === "opened") {
    return (
      <p className="flex items-center gap-2 text-cell font-medium text-up">
        <BadgeCheck className="size-4" aria-hidden /> Your club account is open{club.accountId ? ` (ID ${club.accountId})` : ""}. Sign in to the app with your phone number.
      </p>
    );
  }
  const shownError = error ?? (club.status === "failed" ? club.error : null);
  return (
    <div className="space-y-3 text-cell">
      <p className="text-mute">We send your saved name, phone, email and channel details to open the account. This takes a few seconds.</p>
      {!contactDone && <p className="text-meta text-down">Save your contact details (step 1) first.</p>}
      {!club.configured && <p className="text-meta text-mute">Club account opening is not switched on yet. Please check back soon.</p>}
      {shownError && (
        <div className="space-y-1">
          <p className="flex items-start gap-2 text-meta text-down">
            <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden /> {shownError}
          </p>
          {/phone|mobile|email|number/i.test(shownError) && (
            <button type="button" onClick={onEditContact} className="text-meta font-semibold text-accent">
              Fix my phone / email →
            </button>
          )}
        </div>
      )}
      <Button onClick={open} loading={busy} disabled={busy || !contactDone || !club.configured} icon={<Building2 className="size-4" aria-hidden />}>
        {busy ? "Opening your account…" : club.status === "failed" ? "Try again" : "Open club account"}
      </Button>
    </div>
  );
}

function LeadsStep({ slug }: { slug: string }) {
  const { showToast } = useToast();
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/${slug}`);
      showToast("Link copied.", "success");
    } catch {
      showToast("Could not copy. Copy the link manually.", "error");
    }
  };
  return (
    <div className="space-y-3 text-cell text-mute">
      <ul className="list-disc space-y-1 pl-5">
        <li>Post your landing page link in your Telegram channel, Instagram bio, YouTube descriptions and reels.</li>
        <li>Make short content around the free webinar and ask viewers to register through your link.</li>
        <li>Every sign-up shows up under My Leads; this step completes with your first lead.</li>
      </ul>
      <div className="flex flex-wrap gap-2">
        <Button variant="secondary" onClick={copy}>Copy my link</Button>
        <a href="/partner/portal/leads" className="inline-flex items-center rounded-xl border border-hairline px-4 text-cell font-semibold text-ink hover:bg-bg-alt">My leads</a>
      </div>
    </div>
  );
}
