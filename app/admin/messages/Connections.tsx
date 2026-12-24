"use client";

import { useState } from "react";
import { Badge, Button, Card, CardHeader, EmptyState, ErrorState, Field, Input, NativeSelect, Skeleton } from "@/components/admin/AdminPrimitives";
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";
import { useToast } from "@/components/admin/Toast";
import { api, type Options } from "@/components/hub/kit";
import { fmtDateTime } from "@/lib/app-time";
import { useFetch } from "@/lib/use-async";

interface Bot { id: string; username: string; name: string; owner: string; ok: boolean; error: string | null; subscribers: number }
interface Channel { id: string; title: string; username: string | null; partnerId: string; partner: string; owner: string; ownBot: boolean; companyBot: boolean }
interface Session { id: string; name: string; phoneHint: string; owner: string; status: string; lastSyncAt: string | null; error: string | null }
const M = "/api/admin/messaging";

export function Connections({ options }: { options: Options }) {
  const { showToast } = useToast();
  const bots = useFetch(() => api<{ bots: Bot[]; encryptionReady: boolean }>(`${M}/bots`), []);
  const channels = useFetch(() => api<{ channels: Channel[] }>(`${M}/channels`), []);
  const sessions = useFetch(() => api<{ ready: boolean; sessions: Session[] }>(`${M}/sessions`), []);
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
      bots.reload();
      channels.reload();
      sessions.reload();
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
        <CardHeader title="Bots" description="Create a bot with @BotFather in Telegram, then paste its token here. The token is stored encrypted and never shown again." />
        {state(bots) ?? (
          <div className="space-y-3">
            {bots.data!.bots.map((b) => (
              <div key={b.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-border pb-3 text-sm">
                <div className="min-w-0"><p className="font-medium">@{b.username} <Badge variant={b.ok ? "up" : "warn"}>{b.ok ? "Connected" : "Needs attention"}</Badge></p><p className="text-xs text-warm-gray">{b.owner}, {b.subscribers} subscribers{b.error ? `. ${b.error}` : ""}</p><a className="text-xs text-blue-signal hover:underline" href={`https://t.me/${b.username}?start=hi`} target="_blank" rel="noreferrer">t.me/{b.username}</a></div>
                {b.id !== "platform" && <div className="flex gap-1">{!b.ok && <Button size="sm" variant="secondary" loading={busy === b.id} onClick={() => run(b.id, () => api(`${M}/bots/${b.id}`, { body: {} }).then(() => "Bot connected"))}>Reconnect</Button>}<Button size="sm" variant="ghost" onClick={() => setAsk({ title: `Disconnect @${b.username}?`, message: "Scheduled messages through this bot will fail. Its message history stays.", run: () => api(`${M}/bots/${b.id}`, { method: "DELETE" }) })}>Disconnect</Button></div>}
              </div>
            ))}
            {!bots.data!.encryptionReady ? <p className="text-sm text-warm-gray">Bots can be connected after APP_ENCRYPTION_KEY is set on the server.</p> : (
              <form className="flex flex-col gap-2 sm:flex-row" onSubmit={(e) => { e.preventDefault(); void connect(); }}>
                <Input type="password" autoComplete="off" aria-label="Bot token" placeholder="Bot token from @BotFather" value={token} onChange={(e) => setToken(e.target.value)} />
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
        <CardHeader title="Channels" description="Add your bot to a channel as an admin with the rights Post messages and Invite users. The channel then appears here." />
        {state(channels) ?? (channels.data!.channels.length ? (
          <ul className="divide-y divide-stone-border">
            {channels.data!.channels.map((c) => (
              <li key={c.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                <div className="min-w-0"><p className="truncate font-medium">{c.title}</p><p className="text-xs text-warm-gray">{c.owner}{c.partner ? `, ${c.partner}` : ""}. {c.ownBot ? "Own bot" : "Company bot"}</p></div>
                {c.ownBot && (
                  <div className="flex w-full gap-2 sm:w-auto">
                    {!c.companyBot && <NativeSelect aria-label={`Partner of ${c.title}`} value={c.partnerId} disabled={busy === c.id} onChange={(e) => { const partnerId = e.target.value; void run(c.id, () => api(`${M}/channels/${c.id}`, { method: "PATCH", body: { partnerId } }).then(() => "Channel updated")); }}><option value="">No partner</option>{options.partners.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</NativeSelect>}
                    <Button size="sm" variant="ghost" onClick={() => setAsk({ title: `Disconnect ${c.title}?`, message: "Your bot leaves the channel. Collected numbers stay.", run: () => api(`${M}/channels/${c.id}`, { method: "DELETE" }) })}>Disconnect</Button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        ) : <EmptyState bare title="No channels yet" description="Connect a bot, then make it an admin of your channel." />)}
      </Card>
      <ConfirmDialog isOpen={!!ask} title={ask?.title ?? ""} message={ask?.message} loading={busy === "ask"} onCancel={() => setAsk(null)} onConfirm={() => ask && void run("ask", async () => { await ask.run(); setAsk(null); return "Done"; })} />
    </div>
  );
}
