"use client";

import { useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Building2,
  Check,
  ExternalLink,
  Globe,
  Megaphone,
  Phone,
  Send,
  Smartphone,
  Sparkles,
  Wallet,
} from "lucide-react";
import { Button, Input } from "@/components/admin/AdminPrimitives";
import { useToast } from "@/components/admin/Toast";
import { ChannelConnect } from "@/components/partner/ChannelConnect";
import { ContactEditor } from "@/components/partner/ContactEditor";
import type { OnboardingData, StepState } from "@/lib/onboarding";

const fmt = (iso: string) => new Date(iso).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
const ORDER = ["contact", "telegram", "bynix", "club", "leads"] as const;
type StepKey = (typeof ORDER)[number];

const META: Record<StepKey, { label: string; title: string; hint: string; icon: ReactNode }> = {
  contact: { label: "Contact", title: "Your contact details", hint: "Phone and email for your club account", icon: <Phone className="size-4" aria-hidden /> },
  telegram: { label: "Telegram", title: "Connect your Telegram channel", hint: "Add our bot as admin", icon: <Send className="size-4" aria-hidden /> },
  bynix: { label: "Bynix", title: "Create your Bynix account", hint: "Sign up and save your referral code", icon: <Wallet className="size-4" aria-hidden /> },
  club: { label: "Club", title: "Open your club account", hint: "One tap, lifetime access", icon: <Building2 className="size-4" aria-hidden /> },
  leads: { label: "Leads", title: "Create content, collect leads", hint: "Share your page everywhere", icon: <Megaphone className="size-4" aria-hidden /> },
};

/* Shape system: sharp corners for containers and inputs, rounded-full for anything you tap or that shows status. */
const pillBtn = "[&_button]:rounded-full [&_button]:w-full sm:[&_button]:w-auto";
const linkBase = "inline-flex h-11 w-full items-center justify-center gap-2 rounded-full border px-5 text-cell font-semibold transition-colors sm:w-auto";

/**
 * Setup wizard at the top of the partner dashboard.
 * Mobile: no wrapper card, content sits directly on the page, sticky bottom action bar.
 * Desktop (md+): bordered card.
 */
export function OnboardingCard({ data, slug }: { data: OnboardingData; slug: string }) {
  const current: StepKey | null = ORDER.find((k) => data.steps[k] !== "done") ?? null;
  const [active, setActive] = useState<StepKey>(current ?? "leads");
  const [collapsed, setCollapsed] = useState(data.complete);
  const [finishing, setFinishing] = useState(false);
  const router = useRouter();
  const { showToast } = useToast();

  // Auto-advance: whenever the first unfinished step changes, show it.
  const [lastCurrent, setLastCurrent] = useState(current);
  if (lastCurrent !== current) {
    setLastCurrent(current);
    if (current) setActive(current);
    else setCollapsed(true);
  }

  const idx = ORDER.indexOf(active);
  const pct = finishing ? 100 : Math.round((data.doneCount / data.total) * 100);
  const isDone = data.steps[active] === "done";

  // Done: jump progress to 100%, save it, then the server data refreshes and the card goes away.
  const finish = async () => {
    setFinishing(true);
    try {
      const res = await fetch("/api/partner/onboarding/link-shared", { method: "POST" });
      if (!res.ok) throw new Error("failed");
      showToast("Setup complete. Now share your link everywhere.", "success");
      router.refresh();
    } catch {
      setFinishing(false);
      showToast("Could not finish setup. Please try again.", "error");
    }
  };

  // Everything done: nothing left to do here, so the card is gone.
  if (data.complete) return null;

  if (collapsed) {
    return (
      <section className="flex flex-col gap-3 border-b border-hairline pb-4 sm:flex-row sm:items-center sm:justify-between md:border md:bg-card md:p-5">
        <div className="flex items-center gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-accent text-accent-ink">
            <Sparkles className="size-4" aria-hidden />
          </span>
          <div className="min-w-0">
            <p className="font-semibold text-ink">{data.complete ? "Setup complete" : `${data.doneCount} of ${data.total} steps done`}</p>
            <p className="text-meta text-mute">
              {data.complete ? "Your channel, accounts and page are ready." : "Finish the rest to go live everywhere."}
            </p>
          </div>
        </div>
        <div className={pillBtn}>
          <Button variant="secondary" size="sm" onClick={() => setCollapsed(false)}>
            {data.complete ? "Review steps" : "Continue setup"}
          </Button>
        </div>
      </section>
    );
  }

  return (
    <section className="md:overflow-hidden md:border md:border-hairline md:bg-card">
      {/* Header */}
      <header className="space-y-3 pb-4 md:px-6 md:pb-5 md:pt-6">
        <div className="flex items-center justify-between gap-3">
          <span className="inline-flex items-center rounded-full bg-accent/10 px-3 py-1 text-meta font-semibold text-accent">
            Getting started
          </span>
          <div className="flex items-center gap-2">
            <span className="font-mono text-meta font-semibold text-ink">{pct}%</span>
            {data.complete && (
              <button type="button" onClick={() => setCollapsed(true)} className="rounded-full px-3 py-1 text-meta font-semibold text-mute hover:bg-bg-alt hover:text-ink">
                Hide
              </button>
            )}
          </div>
        </div>

        {/* Progress track */}
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-hairline" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Setup progress">
          <div className="h-full rounded-full bg-accent transition-[width] duration-500" style={{ width: `${pct}%` }} />
        </div>

        <div>
          <p className="text-meta text-mute">{data.complete ? "All steps finished" : `Step ${idx + 1} of ${ORDER.length}`}</p>
          <h2 className="text-xl font-semibold leading-tight text-ink">{data.complete ? "You're all set" : META[active].title}</h2>
        </div>
      </header>

      {/* Step switcher: circles + connectors. Labels show from sm up. */}
      <nav aria-label="Setup steps" className="border-y border-hairline py-3 md:px-6">
        <ol className="flex items-start">
          {ORDER.map((k, i) => {
            const state = data.steps[k];
            const on = k === active;
            const done = state === "done";
            return (
              <li key={k} className="flex flex-1 items-start last:flex-none">
                <button
                  type="button"
                  onClick={() => setActive(k)}
                  aria-current={on ? "step" : undefined}
                  aria-label={`${META[k].label}${done ? " (done)" : ""}`}
                  className="group flex flex-col items-center gap-1.5 outline-none"
                >
                  <span
                    className={`flex size-9 items-center justify-center rounded-full border-2 text-sm font-bold transition-all group-focus-visible:ring-2 group-focus-visible:ring-accent group-focus-visible:ring-offset-2 ${
                      done
                        ? "border-accent bg-accent text-accent-ink"
                        : on
                          ? "border-accent bg-bg text-accent ring-4 ring-accent/15"
                          : "border-hairline-strong bg-bg text-mute group-hover:border-ink"
                    }`}
                  >
                    {done ? <Check className="size-4" aria-hidden /> : i + 1}
                  </span>
                  <span className={`hidden text-meta font-semibold sm:block ${on ? "text-ink" : "text-mute"}`}>{META[k].label}</span>
                </button>
                {i < ORDER.length - 1 && (
                  <span className={`mx-1.5 mt-[17px] h-0.5 min-w-2 flex-1 rounded-full sm:mx-3 ${done ? "bg-accent" : "bg-hairline-strong"}`} aria-hidden />
                )}
              </li>
            );
          })}
        </ol>
        {/* Mobile only: name of the active step, since labels are hidden */}
        <p className="mt-2 text-center text-meta font-semibold text-ink sm:hidden">{META[active].label}</p>
      </nav>

      {/* Step body */}
      <div key={active} className="animate-[f-fadein_.25s_ease-out] space-y-5 py-5 md:px-6 md:py-6">
        <div className="flex items-center justify-between gap-3">
          <p className="min-w-0 text-cell text-mute">{META[active].hint}</p>
          <StepStatus state={data.steps[active]} />
        </div>

        {active === "contact" && <ContactStep data={data} />}
        {active === "telegram" && <TelegramStep t={data.telegram} />}
        {active === "bynix" && <BynixStep bynix={data.bynix} />}
        {active === "club" && <ClubStep club={data.club} contactDone={data.steps.contact === "done"} onEditContact={() => setActive("contact")} />}
        {active === "leads" && <LeadsStep slug={slug} total={data.leads.total} />}
      </div>

      {/* Footer nav: sticky on mobile so it is always reachable */}
      <footer className="sticky bottom-0 z-10 -mx-4 flex items-center justify-between gap-3 border-t border-hairline bg-bg/95 px-4 py-3 backdrop-blur md:static md:mx-0 md:bg-transparent md:px-6 md:py-4">
        <button
          type="button"
          disabled={idx === 0}
          onClick={() => setActive(ORDER[Math.max(0, idx - 1)])}
          className="inline-flex h-11 items-center gap-2 rounded-full px-4 text-cell font-semibold text-mute transition-colors hover:bg-bg-alt hover:text-ink disabled:pointer-events-none disabled:opacity-40"
        >
          <ArrowLeft className="size-4" aria-hidden /> Back
        </button>
        {idx === ORDER.length - 1 ? (
          <button
            type="button"
            onClick={finish}
            disabled={finishing}
            className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-full bg-accent px-8 text-cell font-semibold text-accent-ink transition-opacity hover:opacity-90 disabled:opacity-60 sm:flex-none"
          >
            <Check className="size-4" aria-hidden /> {finishing ? "Finishing…" : "Done"}
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setActive(ORDER[idx + 1])}
            className={`inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-full px-6 text-cell font-semibold transition-opacity sm:flex-none ${
              isDone ? "bg-accent text-accent-ink hover:opacity-90" : "border border-hairline-strong text-ink hover:bg-bg-alt"
            }`}
          >
            {isDone ? "Next step" : "Skip for now"} <ArrowRight className="size-4" aria-hidden />
          </button>
        )}
      </footer>
    </section>
  );
}

function StepStatus({ state }: { state: StepState }) {
  const base = "inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-meta font-semibold";
  if (state === "done")
    return (
      <span className={`${base} bg-accent text-accent-ink`}>
        <Check className="size-3.5" aria-hidden /> Done
      </span>
    );
  if (state === "in_progress") return <span className={`${base} border border-accent text-accent`}>In progress</span>;
  return <span className={`${base} border border-hairline-strong text-mute`}>To do</span>;
}

/** Sharp-cornered panel used for grouped content inside steps. */
function Panel({ children, tone = "plain", className = "" }: { children: ReactNode; tone?: "plain" | "alt" | "accent"; className?: string }) {
  const tones = {
    plain: "border-hairline bg-card",
    alt: "border-hairline bg-bg-alt",
    accent: "border-accent bg-accent/10",
  } as const;
  return <div className={`border p-4 ${tones[tone]} ${className}`}>{children}</div>;
}

function ContactStep({ data }: { data: OnboardingData }) {
  const c = data.contact;
  return (
    <div className="min-w-0 space-y-4 text-cell">
      <p className="text-ink">
        Add your official phone and email. We use them to open your club account
        {c.verifyPhone || c.verifyEmail ? ", and confirm each with a one-time code" : ""}.
      </p>
      <div className={`min-w-0 [&_input]:min-w-0 [&_select]:min-w-0 ${pillBtn}`}>
        <ContactEditor c={c} clubOpen={data.club.status === "opened"} />
      </div>
    </div>
  );
}

function TelegramStep({ t }: { t: OnboardingData["telegram"] }) {
  return (
    <div className="space-y-5 text-cell">
      <div className="grid gap-3 sm:grid-cols-2">
        <Panel tone="alt">
          <p className="font-semibold text-accent">Our team handles</p>
          <ul className="mt-2 space-y-2 text-ink">
            <li className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden /> Daily posts, market updates and webinar reminders</li>
            <li className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden /> All engagement in your channel, in your name</li>
            <li className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden /> Turning channel members into students</li>
          </ul>
        </Panel>
        <Panel>
          <p className="font-semibold text-ink">You focus on</p>
          <ul className="mt-2 space-y-2 text-ink">
            <li className="flex gap-2"><Megaphone className="mt-0.5 size-4 shrink-0" aria-hidden /> Creating reels, videos and posts</li>
            <li className="flex gap-2"><Megaphone className="mt-0.5 size-4 shrink-0" aria-hidden /> Sharing your FreeCourseLink page everywhere</li>
          </ul>
        </Panel>
      </div>

      <p className="text-ink">
        Add our bot as an admin of the channel your page links to:{" "}
        <a href={t.landingLink} target="_blank" rel="noreferrer" className="break-all font-semibold text-accent underline underline-offset-2">
          {t.expectedUsername ? `@${t.expectedUsername}` : t.landingLink}
        </a>
        . That&apos;s all. Nothing to post, nothing to manage.
      </p>

      {t.linkKind === "unknown" && (
        <Panel tone="alt" className="flex items-start gap-2 text-meta text-ink">
          <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
          Your page&apos;s Telegram link doesn&apos;t look like a channel link (https://t.me/yourchannel). Fix it on My Page first.
        </Panel>
      )}
      {t.mismatch && t.primary && (
        <Panel tone="alt" className="flex items-start gap-2 text-meta text-ink">
          <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
          Connected @{t.primary.username}, but your page now links to @{t.expectedUsername}. Connect @{t.expectedUsername}.
        </Panel>
      )}
      {t.primary && !t.mismatch ? (
        <Panel tone="accent" className="flex flex-wrap items-center gap-x-2 gap-y-1 font-semibold text-ink">
          <BadgeCheck className="size-4 shrink-0 text-accent" aria-hidden />
          <span>{t.primary.title} is connected</span>
          <span className="text-meta font-normal text-mute">{fmt(t.primary.connectedAt)}</span>
          {t.extraChannels > 0 && <span className="rounded-full bg-bg px-2 py-0.5 text-meta font-normal text-mute">+{t.extraChannels} more</span>}
        </Panel>
      ) : (
        <div className={pillBtn}>
          <ChannelConnect kind="primary" />
        </div>
      )}
    </div>
  );
}

function BynixStep({ bynix }: { bynix: OnboardingData["bynix"] }) {
  const router = useRouter();
  const { showToast } = useToast();
  const [busy, setBusy] = useState<"" | "open" | "confirm" | "skip" | "reset">("");
  const [ref, setRef] = useState(bynix.referral);

  const call = async (action: "open" | "confirm" | "reset", kind: typeof busy = action, referral?: string) => {
    setBusy(kind);
    const tab = action === "open" ? window.open("", "_blank") : null;
    try {
      const res = await fetch("/api/partner/onboarding/bynix", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(referral ? { action, referral } : { action }),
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
      if (action === "confirm") showToast(referral ? "Referral saved. Bynix step done." : "Bynix step done. Add your referral any time in Settings.", "success");
      router.refresh();
    } catch {
      tab?.close();
      showToast("Network error. Please try again.", "error");
    } finally {
      setBusy("");
    }
  };

  const started = bynix.status !== "not_started";
  const opened = bynix.status === "opened";
  const dot = (on: boolean, n: number) => (
    <span className={`z-[1] flex size-8 shrink-0 items-center justify-center rounded-full text-sm font-bold ${on ? "bg-accent text-accent-ink" : "border-2 border-hairline-strong bg-bg text-mute"}`}>
      {on ? <Check className="size-4" aria-hidden /> : n}
    </span>
  );

  return (
    <ol className="space-y-0 text-cell">
      <li className="relative flex gap-3 pb-6">
        <span className="absolute left-4 top-8 h-[calc(100%-2rem)] w-0.5 -translate-x-1/2 bg-hairline-strong" aria-hidden />
        {dot(started, 1)}
        <div className="min-w-0 flex-1 space-y-3 pt-1">
          <p className="font-semibold text-ink">Create your account through our link</p>
          <div className={pillBtn}>
            <Button variant={started ? "secondary" : "primary"} size="sm" onClick={() => call("open")} loading={busy === "open"} disabled={!!busy} icon={<ExternalLink className="size-4" aria-hidden />}>
              {started ? "Open Bynix again" : "Create Bynix account"}
            </Button>
          </div>
        </div>
      </li>
      <li className="flex gap-3">
        {dot(opened, 2)}
        <form
          className="min-w-0 flex-1 space-y-3 pt-1"
          onSubmit={(e) => {
            e.preventDefault();
            if (ref.trim()) void call("confirm", "confirm", ref.trim());
          }}
        >
          <p className="font-semibold text-ink">Paste your referral code or link</p>
          <p className="text-meta text-mute">You&apos;ll find it inside your new Bynix account.</p>
          <Input value={ref} onChange={(e) => setRef(e.target.value)} placeholder="e.g. ABC123 or https://…" maxLength={500} />
          <div className={pillBtn}>
            <Button type="submit" loading={busy === "confirm"} disabled={!!busy || !ref.trim() || (opened && ref.trim() === bynix.referral)}>
              {opened ? "Update" : "Save & continue"}
            </Button>
          </div>
          {!opened && started && (
            <button type="button" onClick={() => call("confirm", "skip")} disabled={!!busy} className="text-meta font-semibold text-mute underline underline-offset-2 hover:text-ink">
              I created my account, I&apos;ll add the code later
            </button>
          )}
        </form>
      </li>
    </ol>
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
      if (res.ok && data.ok) showToast("Your club account is open.", "success");
      else setError(data.error ?? "Could not open your club account.");
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  if (club.status === "opened") {
    const links = [
      { href: club.links.android, label: "Install on Android", icon: <Smartphone className="size-4" aria-hidden /> },
      { href: club.links.ios, label: "Install on iOS", icon: <Smartphone className="size-4" aria-hidden /> },
      { href: club.links.web, label: "Use on Web", icon: <Globe className="size-4" aria-hidden /> },
    ].filter((l) => l.href);
    return (
      <div className="space-y-4 text-cell">
        <Panel tone="accent">
          <p className="flex items-center gap-2 font-semibold text-ink">
            <BadgeCheck className="size-4 shrink-0 text-accent" aria-hidden /> Lifetime access is active
          </p>
          {club.accountId && <p className="mt-1 font-mono text-meta text-mute">ID {club.accountId}</p>}
          <p className="mt-2 text-mute">
            Sign in with your phone number
            {club.loginPhone ? <> <span className="font-mono font-semibold text-ink">{club.loginPhone}</span></> : ""} and the code you receive. No payment needed.
          </p>
        </Panel>
        {links.length > 0 && (
          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
            {links.map((l, i) => (
              <a
                key={l.label}
                href={l.href}
                target="_blank"
                rel="noreferrer"
                className={`${linkBase} ${i === 0 ? "border-accent bg-accent text-accent-ink hover:opacity-90" : "border-hairline-strong text-ink hover:bg-bg-alt"}`}
              >
                {l.icon} {l.label}
              </a>
            ))}
          </div>
        )}
      </div>
    );
  }

  const shownError = error ?? (club.status === "failed" ? club.error : null);
  return (
    <div className="space-y-4 text-cell">
      <p className="text-ink">One tap: we open your club account with your verified phone and email and give you lifetime access.</p>
      {!contactDone && (
        <Panel tone="alt" className="text-meta text-ink">
          Finish your contact details first.{" "}
          <button type="button" onClick={onEditContact} className="font-semibold text-accent underline underline-offset-2">Go to contact details</button>
        </Panel>
      )}
      {!club.configured && <p className="text-meta text-mute">Club account opening isn&apos;t switched on yet. Please check back soon.</p>}
      {shownError && (
        <Panel tone="alt" className="space-y-1">
          <p className="flex items-start gap-2 text-meta font-semibold text-ink"><AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden /> {shownError}</p>
          {/phone|mobile|email|number/i.test(shownError) && (
            <button type="button" onClick={onEditContact} className="text-meta font-semibold text-accent underline underline-offset-2">Fix my phone or email</button>
          )}
        </Panel>
      )}
      <div className={pillBtn}>
        <Button onClick={open} loading={busy} disabled={busy || !contactDone || !club.configured} icon={<Building2 className="size-4" aria-hidden />}>
          {busy ? "Opening your account…" : club.status === "failed" ? "Try again" : "Open club account"}
        </Button>
      </div>
    </div>
  );
}

function LeadsStep({ total }: { slug: string; total: number }) {
  const ideas = [
    ["Short reels", "30–60s on one trading idea. End with “link in bio for the free class”."],
    ["Bio and stories", "Put your FreeCourseLink page in your Instagram, YouTube and X bios."],
    ["Live sessions", "Mention the free webinar in every live and pin your link in the chat."],
  ];
  return (
    <div className="space-y-5 text-cell">
      {total > 0 && (
        <p className="inline-flex items-center rounded-full bg-accent/10 px-3 py-1 font-semibold text-accent">{total.toLocaleString()} leads so far. Keep going.</p>
      )}
      <ul className="grid gap-3 sm:grid-cols-3">
        {ideas.map(([t, d], i) => (
          <li key={t} className="flex gap-3 border border-hairline bg-card p-4 sm:flex-col">
            <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-accent/10 text-meta font-bold text-accent">{i + 1}</span>
            <div>
              <p className="font-semibold text-ink">{t}</p>
              <p className="mt-1 text-meta text-mute">{d}</p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}