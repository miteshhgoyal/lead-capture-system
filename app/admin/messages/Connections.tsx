"use client";

import { useEffect, useEffectEvent, useState } from "react";
import { Badge, Button, Card, CardHeader, EmptyState, ErrorState, Field, Input, NativeSelect, Skeleton } from "@/components/admin/AdminPrimitives";
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";
import { useToast } from "@/components/admin/Toast";
import { api, type Options } from "@/components/hub/kit";
import { fmtDateTime } from "@/lib/app-time";
import { useApi, useRefreshApi } from "@/lib/use-api";
import { BotPanel } from "@/bot/ui/BotPanel";
import { ChannelsTable } from "./ChannelsTable";

interface Bot { id: string; username: string; name: string; owner: string; ok: boolean; error: string | null; subscribers: number }
interface Channel { id: string; title: string; username: string | null; partnerId: string; partner: string; owner: string; ownBot: boolean; managed: boolean }
interface Session { id: string; name: string; phoneHint: string; owner: string; status: string; lastSyncAt: string | null; error: string | null }
const M = "/api/admin/messaging";

type Step = { status: "pending" | "started" | "connected" | "error" | "expired"; message?: string };
/** Adds the company bot to a channel: open the bot, tap Start, pick the channel. This page notices by itself. */
function TeamConnect({ onConnected }: { onConnected: () => void }) {
  const { showToast } = useToast();
  const url = `${M}/channels/connect`;
  const [s, setS] = useState<{ session: string; url: string } | null>(null);
  const [step, setStep] = useState<Step>({ status: "pending" });
  const [name, setName] = useState("");
  const [busy, setBusy] = useState("");
  const connected = useEffectEvent(() => { setS(null); setName(""); onConnected(); });

  useEffect(() => {
    if (!s) return;
    let stop = false;
    let timer: ReturnType<typeof setTimeout>;
    const tick = async () => {
      const r = await api<Step>(`${url}?session=${s.session}`).catch(() => null);
      if (stop) return;
      if (r?.status === "connected") return connected();
      if (r) setStep(r);
      if (r?.status !== "expired") timer = setTimeout(tick, 3000);
    };
    timer = setTimeout(tick, 2000);
    return () => { stop = true; clearTimeout(timer); };
  }, [s, url]);

  const start = async () => {
    setBusy("start");
    // Opened inside the click, so pop-up blockers allow it.
    const tab = window.open("", "_blank");
    try {
      const r = await api<{ session: string; url: string }>(url, { body: {} });
      setStep({ status: "pending" });
      setS(r);
      if (tab) { tab.opener = null; tab.location.href = r.url; }
    } catch (e) {
      tab?.close();
      showToast((e as Error).message, "error");
    } finally {
      setBusy("");
    }
  };
  const check = async () => {
    setBusy("check");
    try {
      await api(url, { method: "PUT", body: { session: s!.session, username: name } });
      setS(null);
      setName("");
      onConnected();
    } catch (e) {
      showToast((e as Error).message, "error");
    } finally {
      setBusy("");
    }
  };

  const open = s && step.status !== "expired";
  return (
    <div className="mb-3 mt-3 space-y-3">
      <Button size="sm" loading={busy === "start"} onClick={start}>Connect a channel</Button>
      {step.status === "expired" && s && <p className="text-sm text-warm-gray">The request has expired. Press Connect a channel again.</p>}
      {open && (
        <div className="space-y-3 rounded-lg border border-stone-border p-3 text-sm">
          <p role="status" className={step.status === "error" ? "text-down" : ""}>
            {step.status === "error" ? step.message : step.status === "started" ? "Now tap Add to my channel in Telegram, choose your channel and confirm." : "In Telegram, tap Start in the company bot."}{" "}
            <a className="text-blue-signal hover:underline" href={s.url} target="_blank" rel="noreferrer">Open Telegram again</a>
          </p>
          <form className="flex flex-col gap-2 sm:flex-row sm:items-end" onSubmit={(e) => { e.preventDefault(); void check(); }}>
            <div className="sm:w-72"><Field label="Is the bot in your public channel already?"><Input placeholder="@yourchannel" value={name} onChange={(e) => setName(e.target.value)} /></Field></div>
            <Button type="submit" variant="secondary" loading={busy === "check"} disabled={name.trim().length < 3}>Check</Button>
          </form>
        </div>
      )}
    </div>
  );
}

/** A link to send to anyone who should connect their own channels. It lasts until a new one is made. */
function ShareLink() {
  const { showToast } = useToast();
  const url = `${M}/channels/link`;
  const link = useApi<{ url: string | null; people: number }>(url);
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(false);

  const make = async () => {
    setBusy(true);
    try {
      await api(url, { body: {} });
      link.reload();
      setConfirm(false);
      showToast("New link ready", "success");
    } catch (e) {
      showToast((e as Error).message, "error");
    } finally {
      setBusy(false);
    }
  };
  const copy = () => navigator.clipboard.writeText(link.data!.url!).then(() => showToast("Link copied", "success"), () => showToast("Could not copy. Select the link and copy it.", "error"));

  if (!link.data) return link.error ? <p className="mb-3 text-sm text-warm-gray">The share link is not available right now.</p> : null;
  return (
    <div className="mb-3 space-y-2 rounded-lg border border-stone-border p-3 text-sm">
      <p className="font-medium text-ink-black">Share a connect link</p>
      <p className="text-xs text-warm-gray">Whoever you send it to taps Start, then adds the bot to their channel. It works for any number of people and channels, does not expire, and the channels connect to your account.</p>
      {link.data.url ? (
        <>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Input readOnly aria-label="Connect link" value={link.data.url} onFocus={(e) => e.target.select()} />
            <Button size="sm" onClick={copy}>Copy</Button>
            <Button size="sm" variant="secondary" onClick={() => setConfirm(true)}>Regenerate</Button>
          </div>
          <p className="text-xs text-warm-gray">{link.data.people} {link.data.people === 1 ? "person has" : "people have"} used this link.</p>
        </>
      ) : <Button size="sm" variant="secondary" loading={busy} onClick={make}>Create link</Button>}
      <ConfirmDialog isOpen={confirm} title="Make a new link?" message="The old link stops working, also for people who already used it. Channels already connected stay." loading={busy} onCancel={() => setConfirm(false)} onConfirm={() => void make()} />
    </div>
  );
}

export function Connections({ options, onOpenLog }: { options: Options; onOpenLog: (f: { groupId: string }) => void }) {
  const { showToast } = useToast();
  const refresh = useRefreshApi();
  const full = options.viewer.all;
  const [setup, setSetup] = useState(false);
  const bots = useApi<{ bots: Bot[]; encryptionReady: boolean }>(`${M}/bots`);
  const channels = useApi<{ channels: Channel[] }>(`${M}/channels`);
  const sessions = useApi<{ ready: boolean; sessions: Session[] }>(`${M}/sessions`);
  const [ownBot, setOwnBot] = useState(false);
  const [token, setToken] = useState("");
  const [sign, setSign] = useState<{ step: "phone" | "code" | "password"; id: string; value: string }>({ step: "phone", id: "", value: "" });
  const [busy, setBusy] = useState("");
  const [ask, setAsk] = useState<{ title: string; message: string; run: () => Promise<unknown> } | null>(null);

  const run = async (name: string, job: () => Promise<string | void>) => {
    setBusy(name);
    try {
      const text = await job();
      if (text) showToast(text, "success");
    } catch (e) {
      showToast((e as Error).message, "error");
    } finally {
      setBusy("");
      void bots.reload(); // one call refreshes every list
    }
  };
  const connect = () => run("bot", async () => {
    const r = await api<{ username: string; warning?: string }>(`${M}/bots`, { body: { token: token.trim() } });
    setToken("");
    return r.warning || `@${r.username} is connected`;
  });
  const next = () => run("sign", async () => {
    const r = await api<{ id: string; status: string }>(`${M}/sessions`, { body: sign.step === "phone" ? { phone: sign.value } : sign.step === "code" ? { id: sign.id, code: sign.value } : { id: sign.id, password: sign.value } });
    if (r.status === "active") {
      setSign({ step: "phone", id: "", value: "" });
      return "Telegram account connected";
    }
    setSign({ step: r.status === "password" ? "password" : "code", id: r.id, value: "" });
  });
  const state = (s: { data: unknown; error: string | null; reload: () => void }) => s.error ? <ErrorState bare message={s.error} onRetry={s.reload} /> : !s.data ? <Skeleton className="h-24" /> : null;

  return (
    <div className="grid items-start gap-4 lg:grid-cols-2">
      <Card>
        <CardHeader title="Bots" description="Everyone uses the company bot. You do not need a bot of your own." />
        {state(bots) ?? (
          <div className="space-y-3">
            {bots.data!.bots.map((b) => (
              <div key={b.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-border pb-3 text-sm">
                <div className="min-w-0"><p className="font-medium">@{b.username} <Badge variant={b.ok ? "up" : "warn"}>{b.ok ? "Connected" : "Needs attention"}</Badge></p><p className="text-xs text-warm-gray">{b.owner}, {b.subscribers} subscribers{b.error ? `. ${b.error}` : ""}</p><a className="text-xs text-blue-signal hover:underline" href={`https://t.me/${b.username}?start=hi`} target="_blank" rel="noreferrer">t.me/{b.username}</a></div>
                {b.id !== "platform" && <div className="flex gap-1">{!b.ok && <Button size="sm" variant="secondary" loading={busy === b.id} onClick={() => run(b.id, () => api(`${M}/bots/${b.id}`, { body: {} }).then(() => "Bot connected"))}>Reconnect</Button>}<Button size="sm" variant="ghost" onClick={() => setAsk({ title: `Disconnect @${b.username}?`, message: "Scheduled messages through this bot will fail. Its message history stays.", run: () => api(`${M}/bots/${b.id}`, { method: "DELETE" }) })}>Disconnect</Button></div>}
              </div>
            ))}
            {!ownBot ? <Button size="sm" variant="ghost" onClick={() => setOwnBot(true)}>Use my own bot instead (optional)</Button> : !bots.data!.encryptionReady ? <p className="text-sm text-warm-gray">Bots can be connected after APP_ENCRYPTION_KEY is set on the server.</p> : (
              <form className="flex flex-col gap-2 sm:flex-row sm:flex-wrap" onSubmit={(e) => { e.preventDefault(); void connect(); }}>
                <p className="w-full text-xs text-warm-gray">Create a bot with @BotFather, paste its token here, then add it to a channel that has no connected bot yet. The token is stored encrypted and never shown again.</p>
                <Input className="sm:flex-1" type="password" autoComplete="off" aria-label="Bot token" placeholder="Bot token from @BotFather" value={token} onChange={(e) => setToken(e.target.value)} />
                <Button type="submit" loading={busy === "bot"} disabled={!token.trim()}>Connect</Button>
              </form>
            )}
          </div>
        )}
      </Card>
      <Card>
        <CardHeader title="Telegram account for views" description="Sign in with an account that is an admin of your channels. It is only used to read views and channel statistics." />
        {state(sessions) ?? (
          <div className="space-y-3">
            {sessions.data!.sessions.map((s) => (
              <div key={s.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-border pb-3 text-sm">
                <div><p className="font-medium">{s.name} <Badge variant={s.status === "active" ? "up" : "warn"}>{s.status === "active" ? "Connected" : "Sign in again"}</Badge></p><p className="text-xs text-warm-gray">{s.phoneHint}, {s.owner}. {s.lastSyncAt ? `Updated ${fmtDateTime(s.lastSyncAt)}` : "Not updated yet"}{s.error ? `. ${s.error}` : ""}</p></div>
                <div className="flex gap-1">{s.status === "active" && <Button size="sm" variant="secondary" loading={busy === s.id} onClick={() => run(s.id, () => api<{ channels: number }>(`${M}/sessions/${s.id}`, { body: {} }).then((r) => `Updated ${r.channels} channels`))}>Update now</Button>}<Button size="sm" variant="ghost" onClick={() => setAsk({ title: "Remove this account?", message: "We sign out of Telegram and delete the stored session. Collected numbers stay.", run: () => api(`${M}/sessions/${s.id}`, { method: "DELETE" }) })}>Remove</Button></div>
              </div>
            ))}
            {!sessions.data!.ready ? <p className="text-sm text-warm-gray">Views are not available until TELEGRAM_API_ID, TELEGRAM_API_HASH and APP_ENCRYPTION_KEY are set on the server.</p> : (
              <form className="space-y-2" onSubmit={(e) => { e.preventDefault(); void next(); }}>
                <Field label={sign.step === "phone" ? "Phone number with country code" : sign.step === "code" ? "Code from Telegram" : "Two-step verification password"}>
                  <Input key={sign.step} type={sign.step === "password" ? "password" : sign.step === "phone" ? "tel" : "text"} inputMode={sign.step === "code" ? "numeric" : undefined} autoComplete="off" value={sign.value} onChange={(e) => setSign({ ...sign, value: e.target.value })} />
                </Field>
                <div className="flex gap-2"><Button type="submit" loading={busy === "sign"} disabled={!sign.value.trim()}>{sign.step === "phone" ? "Send code" : "Sign in"}</Button>{sign.step !== "phone" && <Button variant="ghost" onClick={() => setSign({ step: "phone", id: "", value: "" })}>Start over</Button>}</div>
              </form>
            )}
          </div>
        )}
      </Card>
      <Card className="lg:col-span-2">
        <CardHeader title="Channels" description="Press Connect a channel, tap Start in Telegram, then choose your channel. Each channel has one owner and one bot." />
        <TeamConnect onConnected={() => { void refresh(); showToast("Channel connected", "success"); }} />
        <ShareLink />
        {!full && (state(channels) ?? (channels.data!.channels.length ? (
          <ul className="divide-y divide-stone-border">
            {channels.data!.channels.map((c) => (
              <li key={c.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                <div className="min-w-0"><p className="truncate font-medium">{c.title}</p><p className="text-xs text-warm-gray">{c.owner}{c.partner ? `, ${c.partner}` : ""}. {c.ownBot ? "Own bot" : "Company bot"}</p></div>
                {c.managed && (
                  <div className="flex w-full gap-2 sm:w-auto">
                    <NativeSelect aria-label={`Partner of ${c.title}`} value={c.partnerId} disabled={busy === c.id} onChange={(e) => { const partnerId = e.target.value; void run(c.id, () => api(`${M}/channels/${c.id}`, { method: "PATCH", body: { partnerId } }).then(() => "Channel updated")); }}><option value="">No partner</option>{options.partners.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</NativeSelect>
                    <Button size="sm" variant="ghost" onClick={() => setAsk({ title: `Disconnect ${c.title}?`, message: "The bot leaves the channel. Collected numbers stay.", run: () => api(`${M}/channels/${c.id}`, { method: "DELETE" }) })}>Disconnect</Button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        ) : <EmptyState bare title="No channels yet" description="Press Connect a channel to add the first one." />))}
      </Card>
      {full && (
        <div className="min-w-0 space-y-4 lg:col-span-2">
          <ChannelsTable trader={false} partners={options.partners} onOpenLog={onOpenLog} />
          <details className="rounded-xl border border-stone-border bg-pure-white p-4" onToggle={(e) => setSetup(e.currentTarget.open)}>
            <summary className="cursor-pointer text-sm font-medium text-ink-black">Company bot setup and webhook</summary>
            {setup && <div className="mt-4"><BotPanel /></div>}
          </details>
        </div>
      )}
      <ConfirmDialog isOpen={!!ask} title={ask?.title ?? ""} message={ask?.message} loading={busy === "ask"} onCancel={() => setAsk(null)} onConfirm={() => ask && void run("ask", async () => { await ask.run(); setAsk(null); return "Done"; })} />
    </div>
  );
}
