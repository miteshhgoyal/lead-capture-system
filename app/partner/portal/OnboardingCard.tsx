"use client";

import { useState, useSyncExternalStore, type ReactNode } from "react";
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
  Smartphone,
} from "lucide-react";
import { Badge, Button, Input, Progress } from "@/components/admin/AdminPrimitives";
import { useToast } from "@/components/admin/Toast";
import { ChannelConnect } from "@/components/partner/ChannelConnect";
import { ContactEditor } from "@/components/partner/ContactEditor";
import type { OnboardingData, StepState } from "@/lib/onboarding";

const fmt = (iso: string) => new Date(iso).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" });
const ORDER = ["contact", "telegram", "bynix", "club", "leads"] as const;
type StepKey = (typeof ORDER)[number];

const META: Record<StepKey, { label: string; title: string; hint: string }> = {
  contact: { label: "Contact", title: "Contact details", hint: "We use these to reach you and to sign you in to the club." },
  telegram: { label: "Telegram", title: "Connect your Telegram channel", hint: "Add our bot as an admin of your channel." },
  bynix: { label: "Bynix", title: "Bynix account", hint: "Create your account, then save your referral code." },
  club: { label: "Club", title: "Club account", hint: "One tap, lifetime access." },
  leads: { label: "First leads", title: "Get your first leads", hint: "Share your page everywhere." },
};

const HIDE_KEY = "fcl:setup-hidden";
const hideListeners = new Set<() => void>();
const readHidden = () => {
  try {
    return localStorage.getItem(HIDE_KEY) === "1";
  } catch {
    return false;
  }
};
/** Hidden steps stay hidden on this device until shown again. */
function useHidden() {
  const hidden = useSyncExternalStore(
    (cb) => {
      hideListeners.add(cb);
      return () => hideListeners.delete(cb);
    },
    readHidden,
    () => false
  );
  const set = (v: boolean) => {
    try {
      localStorage.setItem(HIDE_KEY, v ? "1" : "0");
    } catch {
      /* storage blocked */
    }
    hideListeners.forEach((l) => l());
  };
  return [hidden, set] as const;
}

/**
 * Setup workflow card at the top of the partner dashboard.
 */
export function OnboardingCard({ data, slug }: { data: OnboardingData; slug: string }) {
  const current: StepKey | null = ORDER.find((k) => data.steps[k] !== "done") ?? null;
  const [active, setActive] = useState<StepKey>(current ?? "leads");
  const [hidden, setHidden] = useHidden();
  const [finishing, setFinishing] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const router = useRouter();
  const { showToast } = useToast();

  // Auto-advance: whenever the first unfinished step changes, show it.
  const [lastCurrent, setLastCurrent] = useState(current);
  if (lastCurrent !== current) {
    setLastCurrent(current);
    if (current) setActive(current);
  }

  const idx = ORDER.indexOf(active);
  const pct = finishing ? 100 : Math.round((data.doneCount / data.total) * 100);
  const isDone = data.steps[active] === "done";

  const finish = async () => {
    if (finishing) return;
    const firstMissing = ORDER.find((k) => k !== "leads" && data.steps[k] !== "done");
    if (firstMissing) {
      setActive(firstMissing);
      showToast(`Complete "${META[firstMissing].label}" first to finish setup.`, "info");
      return;
    }

    setDismissed(true);
    setFinishing(true);
    try {
      const res = await fetch("/api/partner/onboarding/link-shared", { method: "POST" });
      if (!res.ok) throw new Error("failed");
      showToast("Setup complete. Now share your link everywhere.", "success");
      router.refresh();
    } catch {
      setDismissed(false);
      showToast("Could not finish setup. Please try again.", "error");
    } finally {
      setFinishing(false);
    }
  };

  if (data.complete || dismissed) return null;

  return (
    <section className="rounded-[11px] border border-stone-border bg-pure-white px-4 py-3.5" aria-label="Getting started">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-ink-black">
          Get started: {data.doneCount} of {data.total} done
        </h2>
        <Button variant="secondary" size="sm" aria-expanded={!hidden} onClick={() => setHidden(!hidden)}>
          {hidden ? "Show steps" : "Hide steps"}
        </Button>
      </header>
      <Progress value={pct} label="Setup progress" className="mt-2.5 h-1.5!" />

      {!hidden && (
        <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-[190px_minmax(0,1fr)]">
          <nav aria-label="Setup steps">
            <ol className="flex gap-1 overflow-x-auto [scrollbar-width:none] sm:flex-col sm:gap-0.5">
              {ORDER.map((k, i) => {
                const on = k === active;
                const done = data.steps[k] === "done";
                return (
                  <li key={k} className="shrink-0">
                    <button
                      type="button"
                      onClick={() => setActive(k)}
                      aria-current={on ? "step" : undefined}
                      aria-label={`${META[k].label}${done ? " (done)" : ""}`}
                      className={`flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-2 py-1.5 text-left text-sm ${
                        on ? "bg-blue-wash font-semibold text-ink-black" : "text-warm-gray hover:bg-stone-canvas"
                      }`}
                    >
                      <span
                        className={`flex size-[22px] shrink-0 items-center justify-center rounded-full border text-[11px] ${
                          done ? "border-blue-signal bg-blue-signal text-pure-white" : "border-stone-muted bg-pure-white"
                        }`}
                      >
                        {done ? <Check className="size-3" strokeWidth={2.5} aria-hidden="true" /> : i + 1}
                      </span>
                      {META[k].label}
                    </button>
                  </li>
                );
              })}
            </ol>
          </nav>

          <div className="min-w-0 sm:border-l sm:border-stone-border sm:pl-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-ink-black">{META[active].title}</h3>
              <StepStatus state={data.steps[active]} />
            </div>
            <p className="mb-3 mt-0.5 text-sm text-warm-gray">{META[active].hint}</p>

            <div key={active} className="animate-[f-fadein_.2s_ease-out]">
              {active === "contact" && <ContactStep data={data} />}
              {active === "telegram" && <TelegramStep t={data.telegram} />}
              {active === "bynix" && <BynixStep bynix={data.bynix} />}
              {active === "club" && <ClubStep club={data.club} contactDone={data.steps.contact === "done"} onEditContact={() => setActive("contact")} />}
              {active === "leads" && <LeadsStep slug={slug} total={data.leads.total} />}
            </div>

            <footer className="mt-4 flex items-center justify-between gap-2 border-t border-stone-border pt-3">
              <Button
                variant="ghost"
                size="sm"
                disabled={idx === 0}
                onClick={() => setActive(ORDER[Math.max(0, idx - 1)])}
                icon={<ArrowLeft className="size-3.5" strokeWidth={1.75} aria-hidden="true" />}
              >
                Back
              </Button>
              {idx === ORDER.length - 1 ? (
                <Button size="sm" onClick={finish} loading={finishing} icon={<Check className="size-3.5" strokeWidth={2} aria-hidden="true" />}>
                  {finishing ? "Finishing…" : "Done"}
                </Button>
              ) : (
                <Button size="sm" variant={isDone ? "primary" : "secondary"} onClick={() => setActive(ORDER[idx + 1])}>
                  <span>{isDone ? "Next step" : "Skip for now"}</span>
                  <ArrowRight className="size-3.5" strokeWidth={1.75} aria-hidden="true" />
                </Button>
              )}
            </footer>
          </div>
        </div>
      )}
    </section>
  );
}

function StepStatus({ state }: { state: StepState }) {
  if (state === "done") {
    return (
      <Badge variant="up">
        <Check className="size-3" strokeWidth={2} aria-hidden="true" /> Done
      </Badge>
    );
  }
  if (state === "in_progress") return <Badge variant="accent">In progress</Badge>;
  return <Badge variant="mute">To do</Badge>;
}

function Panel({ children, tone = "plain", className = "" }: { children: ReactNode; tone?: "plain" | "alt" | "accent" | "warn"; className?: string }) {
  const tones = {
    plain: "border-stone-border bg-pure-white",
    alt: "border-stone-border bg-stone-canvas",
    accent: "border-blue-edge/30 bg-blue-wash/35",
    warn: "border-warn-border bg-warn-bg",
  } as const;
  return <div className={`rounded-[10px] border p-4 ${tones[tone]} ${className}`}>{children}</div>;
}

function ContactStep({ data }: { data: OnboardingData }) {
  const c = data.contact;
  return (
    <div className="min-w-0 space-y-4 text-sm">
      <p className="text-ink-body">
        Add your official phone and email. We use them to open your club account
        {c.verifyPhone || c.verifyEmail ? ", and confirm each with a one-time code" : ""}.
      </p>
      <div className="min-w-0 [&_input]:min-w-0 [&_select]:min-w-0">
        <ContactEditor c={c} clubOpen={data.club.status === "opened"} />
      </div>
    </div>
  );
}

function TelegramStep({ t }: { t: OnboardingData["telegram"] }) {
  return (
    <div className="space-y-5 text-sm">
      <div className="grid gap-3 sm:grid-cols-2">
        <Panel tone="accent">
          <p className="font-medium text-ink-black">Our team handles</p>
          <ul className="mt-2.5 space-y-2 text-ink-black">
            <li className="flex gap-2">
              <Check className="mt-0.5 size-4 shrink-0 text-blue-edge" strokeWidth={1.75} aria-hidden="true" />
              Daily posts, market updates and webinar reminders
            </li>
            <li className="flex gap-2">
              <Check className="mt-0.5 size-4 shrink-0 text-blue-edge" strokeWidth={1.75} aria-hidden="true" />
              All engagement in your channel, in your name
            </li>
            <li className="flex gap-2">
              <Check className="mt-0.5 size-4 shrink-0 text-blue-edge" strokeWidth={1.75} aria-hidden="true" />
              Turning channel members into students
            </li>
          </ul>
        </Panel>
        <Panel tone="alt">
          <p className="font-medium text-ink-black">You focus on</p>
          <ul className="mt-2.5 space-y-2 text-warm-gray">
            <li className="flex gap-2">
              <Megaphone className="mt-0.5 size-4 shrink-0 text-ash-gray" strokeWidth={1.35} aria-hidden="true" />
              Creating reels, videos and posts
            </li>
            <li className="flex gap-2">
              <Megaphone className="mt-0.5 size-4 shrink-0 text-ash-gray" strokeWidth={1.35} aria-hidden="true" />
              Sharing your FreeCourseLink page everywhere
            </li>
          </ul>
        </Panel>
      </div>

      <p className="text-ink-black">
        Add our bot as an admin of the channel your page links to:{" "}
        {t.landingLink ? (
          <a href={t.landingLink} target="_blank" rel="noreferrer" className="break-all font-medium text-blue-edge underline underline-offset-2">
            {t.expectedUsername ? `@${t.expectedUsername}` : t.landingLink}
          </a>
        ) : (
          <span className="font-medium">your page has no channel link yet, ask your admin to add it</span>
        )}
        . That&apos;s all. Nothing to post, nothing to manage.
      </p>

      {t.linkKind === "unknown" && (
        <Panel tone="warn" className="flex items-start gap-2.5 text-xs font-medium text-warn">
          <AlertTriangle className="mt-0.5 size-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
          <span>Your page&apos;s Telegram link doesn&apos;t look like a channel link (https://t.me/yourchannel). Ask your admin to correct it.</span>
        </Panel>
      )}
      {t.mismatch && t.primary && (
        <Panel tone="warn" className="flex items-start gap-2.5 text-xs font-medium text-warn">
          <AlertTriangle className="mt-0.5 size-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
          <span>Connected @{t.primary.username}, but your page now links to @{t.expectedUsername}. Connect @{t.expectedUsername}.</span>
        </Panel>
      )}
      {t.primary && !t.mismatch ? (
        <Panel tone="accent" className="flex flex-wrap items-center gap-x-2 gap-y-1 font-semibold text-ink">
          <BadgeCheck className="size-4 shrink-0 text-blue-edge" strokeWidth={1.75} aria-hidden="true" />
          <span>{t.primary.title} is connected</span>
          <span className="text-xs font-normal text-mute">{fmt(t.primary.connectedAt)}</span>
          {t.extraChannels > 0 && <Badge variant="mute">+{t.extraChannels} more</Badge>}
        </Panel>
      ) : (
        <ChannelConnect kind="primary" />
      )}
    </div>
  );
}

function BynixStep({ bynix }: { bynix: OnboardingData["bynix"] }) {
  const router = useRouter();
  const { showToast } = useToast();
  const [busy, setBusy] = useState<"" | "open" | "confirm" | "skip" | "reset">("");
  const [ref, setRef] = useState(bynix.referral);
  const [error, setError] = useState("");

  const call = async (action: "open" | "confirm" | "reset", kind: typeof busy = action, referral?: string) => {
    setBusy(kind);
    setError("");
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
        return setError(data.error ?? "Something went wrong.");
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
      setError("Network error. Please try again.");
    } finally {
      setBusy("");
    }
  };

  const started = bynix.status !== "not_started";
  const opened = bynix.status === "opened";
  const dot = (on: boolean, n: number) => (
    <span
      className={`z-[1] flex size-8 shrink-0 items-center justify-center rounded-full text-xs font-medium ${
        on ? "bg-soot text-pure-white" : "border border-stone-muted bg-pure-white text-warm-gray"
      }`}
    >
      {on ? <Check className="size-4" strokeWidth={1.75} aria-hidden="true" /> : n}
    </span>
  );

  return (
    <ol className="space-y-0 text-sm">
      <li className="relative flex gap-3.5 pb-6">
        <span className="absolute left-4 top-8 h-[calc(100%-2rem)] w-0.5 -translate-x-1/2 bg-hairline-strong" aria-hidden="true" />
        {dot(started, 1)}
        <div className="min-w-0 flex-1 space-y-3 pt-1">
          <p className="font-semibold text-ink">Create your account through our link</p>
          <Button
            variant={started ? "secondary" : "primary"}
            size="sm"
            onClick={() => call("open")}
            loading={busy === "open"}
            disabled={!!busy}
            icon={<ExternalLink className="size-3.5" strokeWidth={1.75} aria-hidden="true" />}
          >
            {started ? "Open Bynix again" : "Create Bynix account"}
          </Button>
        </div>
      </li>
      <li className="flex gap-3.5">
        {dot(opened, 2)}
        <form
          className="min-w-0 flex-1 space-y-3 pt-1"
          onSubmit={(e) => {
            e.preventDefault();
            if (ref.trim()) void call("confirm", "confirm", ref.trim());
          }}
        >
          <div>
            <p className="font-semibold text-ink">Paste your referral code or link</p>
            <p className="mt-0.5 text-xs text-mute">You&apos;ll find it inside your new Bynix account.</p>
          </div>
          <Input value={ref} onChange={(e) => setRef(e.target.value)} placeholder="e.g. ABC123 or https://…" maxLength={500} />
          {error && (
            <p role="alert" className="text-xs font-medium text-down">
              {error}
            </p>
          )}
          <div className="flex flex-wrap items-center gap-3">
            <Button type="submit" size="sm" loading={busy === "confirm"} disabled={!!busy || !ref.trim() || (opened && ref.trim() === bynix.referral)}>
              {opened ? "Update" : "Save & continue"}
            </Button>
            {!opened && started && (
              <button
                type="button"
                onClick={() => call("confirm", "skip")}
                disabled={!!busy}
                className="text-xs font-medium text-mute underline underline-offset-2 hover:text-ink"
              >
                I created my account, I&apos;ll add the code later
              </button>
            )}
          </div>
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
      { href: club.links.android, label: "Install on Android", icon: <Smartphone className="size-4" strokeWidth={1.5} aria-hidden="true" /> },
      { href: club.links.ios, label: "Install on iOS", icon: <Smartphone className="size-4" strokeWidth={1.5} aria-hidden="true" /> },
      { href: club.links.web, label: "Use on Web", icon: <Globe className="size-4" strokeWidth={1.5} aria-hidden="true" /> },
    ].filter((l) => l.href);
    return (
      <div className="space-y-4 text-sm">
        <Panel tone="accent">
          <p className="flex items-center gap-2 font-semibold text-ink">
            <BadgeCheck className="size-4 shrink-0 text-blue-edge" strokeWidth={1.75} aria-hidden="true" /> Lifetime access is active
          </p>
          {club.accountId && <p className="mt-1 font-mono text-xs text-mute">ID {club.accountId}</p>}
          <p className="mt-2 text-ink-body">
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
                className={`inline-flex h-9 items-center justify-center gap-2 rounded-full px-4 text-xs transition ${
                  i === 0
                    ? "border border-blue-edge bg-blue-signal font-medium text-pure-white hover:bg-blue-edge"
                    : "border border-stone-border bg-transparent font-normal text-ink-black hover:bg-stone-canvas"
                }`}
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
    <div className="space-y-4 text-sm">
      <p className="text-ink-body">One tap: we open your club account with your verified phone and email and give you lifetime access.</p>
      {!contactDone && (
        <Panel tone="warn" className="text-xs font-medium text-warn">
          Finish your contact details first.{" "}
          <button type="button" onClick={onEditContact} className="font-medium text-blue-edge underline underline-offset-2">
            Go to contact details
          </button>
        </Panel>
      )}
      {!club.configured && <p className="text-xs text-warm-gray">Club account opening isn&apos;t switched on yet. Please check back soon.</p>}
      {shownError && (
        <Panel tone="warn" className="space-y-1.5">
          <p className="flex items-start gap-2 text-xs font-medium text-warn">
            <AlertTriangle className="mt-0.5 size-4 shrink-0" strokeWidth={1.5} aria-hidden="true" /> {shownError}
          </p>
          {/phone|mobile|email|number/i.test(shownError) && (
            <button type="button" onClick={onEditContact} className="text-xs font-medium text-blue-edge underline underline-offset-2">
              Fix my phone or email
            </button>
          )}
        </Panel>
      )}
      <Button
        onClick={open}
        loading={busy}
        disabled={busy || !contactDone || !club.configured}
        icon={<Building2 className="size-4" strokeWidth={1.5} aria-hidden="true" />}
      >
        {busy ? "Opening your account…" : club.status === "failed" ? "Try again" : "Open club account"}
      </Button>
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
    <div className="space-y-4 text-sm">
      {total > 0 && <Badge variant="accent">{total.toLocaleString()} leads so far. Keep going.</Badge>}
      <ul className="grid gap-3 sm:grid-cols-3">
        {ideas.map(([t, d], i) => (
          <li key={t} className="flex gap-3 rounded-[10px] border border-stone-border bg-stone-canvas p-4 sm:flex-col">
            <span className="flex size-7 shrink-0 items-center justify-center rounded-[4px] border border-stone-border bg-pure-white text-xs font-medium text-ink-black">
              {i + 1}
            </span>
            <div>
              <p className="font-medium text-ink-black">{t}</p>
              <p className="mt-1 text-xs leading-relaxed text-warm-gray">{d}</p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
