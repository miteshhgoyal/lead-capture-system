"use client";

import { useEffect, useMemo, useState } from "react";
import { Megaphone, Send } from "lucide-react";
import { Button, Card, CardHeader, Checkbox, Field, Input, Modal, NativeSelect, SearchInput, SegmentedControl, Textarea } from "@/components/admin/AdminPrimitives";
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";
import { useToast } from "@/components/admin/Toast";
import { api, type Options } from "@/components/hub/kit";
import { APP_TZ_LABEL, fmtDateTime, fromZonedInput, toZonedInput } from "@/lib/app-time";
import { AttachmentPicker, useAttachments } from "@/components/hub/attachments";
import { MAX_CAPTION } from "@/lib/telegram/media-rules";
import { BROKER_TEMPLATES } from "@/lib/telegram/promo";
import { useApi } from "@/lib/use-api";
import { BrokerPromoPanel, type BrokerReach } from "./BrokerPromoPanel";

/** "direct": your words, to bot users and channels, now or later. "ai": reworded for each partner's channel. */
export type Mode = "direct" | "ai";
type Attachments = ReturnType<typeof useAttachments>;
type Scope = "all" | "primary";

const MAX_DIRECT = 3500;
const MAX_AI = 4000;
const MODES: Record<Mode, { label: string; about: string; tags: string[] }> = {
  direct: { label: "Send as written", about: "Your exact words go to bot users and channels, now or at a set time.", tags: ["{name}", "{partner}", "{page}", "{bynix}"] },
  ai: { label: "AI rewrite for each partner", about: "AI rewords it in each partner's style, swaps your name for theirs and posts it to their channels.", tags: ["{name}", "{link}", "{telegram}"] },
};

/** One message box for both ways of sending. `options` is only needed (and only loaded) for direct sending. */
export function Compose({ modes, options, onSent }: { modes: Mode[]; options: Options | null; onSent: (mode: Mode) => void }) {
  const [mode, setMode] = useState<Mode>(modes[0]);
  const [text, setText] = useState("");
  const att = useAttachments();
  // Broker promo: `draft` is what was in the box before, put back on cancel.
  const [promo, setPromo] = useState<{ draft: string } | null>(null);
  const [scope, setScope] = useState<Scope>("all");
  const { data: broker } = useApi<BrokerReach>(promo ? `/api/admin/telegram/broadcasts/promo?scope=${scope}` : null);

  const limit = att.files.length ? MAX_CAPTION : mode === "ai" ? MAX_AI : MAX_DIRECT;
  const stopPromo = () => {
    setText(promo?.draft ?? "");
    setPromo(null);
  };
  const switchMode = (next: Mode) => {
    if (next === "direct" && promo) stopPromo();
    setMode(next);
  };
  const sent = () => {
    setText("");
    setPromo(null);
    att.clear();
    onSent(mode);
  };

  return (
    <div className="space-y-4">
      {modes.length > 1 && <SegmentedControl value={mode} onChange={switchMode} items={modes.map((m) => ({ value: m, label: MODES[m].label }))} />}
      <p className="text-sm text-warm-gray">{MODES[mode].about}</p>
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <Card className="space-y-4">
          <CardHeader title="Message" />
          <div {...att.zone}>
            <Field label="Text" hint={`${text.length} of ${limit}. You can use ${MODES[mode].tags.join(" ")}.`} error={text.length > limit ? `Up to ${limit} characters${att.files.length ? " with files attached" : ""}` : undefined}>
              <Textarea rows={8} value={text} onChange={(e) => setText(e.target.value)} placeholder="Write your message" />
            </Field>
            <AttachmentPicker att={att} />
          </div>
          {mode === "ai" && (promo ? (
            <BrokerPromoPanel text={text} onPick={setText} onCancel={stopPromo} reach={broker ?? null} />
          ) : (
            <Button type="button" variant="secondary" size="sm" icon={<Megaphone className="size-4" aria-hidden="true" />} onClick={() => { setPromo({ draft: text }); setText(BROKER_TEMPLATES[0].text); }}>
              Promote Broker
            </Button>
          ))}
        </Card>
        {mode === "direct" && options ? (
          <DirectSend options={options} text={text} limit={limit} att={att} onSent={sent} />
        ) : (
          <AiSend text={text} limit={limit} att={att} scope={scope} setScope={setScope} promo={!!promo} broker={broker ?? null} onSent={sent} />
        )}
      </div>
    </div>
  );
}

const problemWith = (text: string, limit: number, att: Attachments): string =>
  !text.trim() && !att.files.length ? "Write a message or attach a file" : text.length > limit ? `Shorten the text to ${limit} characters` : att.problem || "";

interface Count { total: number; users: number; channels: number; groups: { id: string; name: string; n: number }[] }

function DirectSend({ options, text, limit, att, onSent }: { options: Options; text: string; limit: number; att: Attachments; onSent: () => void }) {
  const { showToast } = useToast();
  const all = options.viewer.all;
  const groups = useMemo(() => {
    const n = (id: string) => options.partners.filter((p) => p.owner === id).length;
    const list = options.subadmins.map((s) => ({ id: s.id, name: `${s.name}: users`, n: n(s.id) }));
    return all ? [...list, { id: "admin", name: "Admin's own users", n: n("admin") }, { id: "self", name: "Self-registered users", n: n("self") }] : list;
  }, [options, all]);
  const [picked, setPicked] = useState<string[]>([]);
  const [partnerIds, setPartnerIds] = useState<string[]>([]);
  const [some, setSome] = useState(false);
  const [find, setFind] = useState("");
  const [users, setUsers] = useState(true);
  const [channels, setChannels] = useState(true);
  const [when, setWhen] = useState<"now" | "later">("now");
  const [at, setAt] = useState("");
  const [count, setCount] = useState<{ key: string; data: Count | null; error: string } | null>(null);
  const [confirm, setConfirm] = useState<{ count: Count; requestId: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const files = att.files;

  const audience = { groups: picked, partnerIds: some ? partnerIds : [], users, channels };
  const ready = picked.length > 0 && (users || channels) && (!some || partnerIds.length > 0);
  const key = ready ? JSON.stringify(audience) : "";
  useEffect(() => {
    if (!key) return;
    let stale = false;
    const t = setTimeout(() => {
      api<Count>("/api/admin/messaging/audience", { body: JSON.parse(key) }).then(
        (data) => !stale && setCount({ key, data, error: "" }),
        (e: Error) => !stale && setCount({ key, data: null, error: e.message })
      );
    }, 300);
    return () => {
      stale = true;
      clearTimeout(t);
    };
  }, [key]);
  const now = count?.key === key && key ? count : null;

  const time = when === "later" ? fromZonedInput(at) : null;
  const problem = problemWith(text, limit, att)
    || (!ready ? "Choose who to send to"
      : when === "later" && !time ? "Choose a date and time"
      : !now ? "Counting recipients" : now.error || (!now.data?.total ? "Nobody to send to" : ""));

  const send = async () => {
    if (!confirm) return;
    setBusy(true);
    try {
      await api("/api/admin/messaging/messages", { body: { text, media: att.ids, audience, scheduledAt: time ? time.toISOString() : null, expected: confirm.count.total, confirm: true, requestId: confirm.requestId } });
      showToast(time ? "Message scheduled" : "Sending has started", "success");
      setConfirm(null);
      onSent();
    } catch (e) {
      showToast((e as Error).message, "error");
      setConfirm(null);
      setCount(null);
      const fresh = await api<Count>("/api/admin/messaging/audience", { body: audience }).catch(() => null);
      if (fresh) setCount({ key, data: fresh, error: "" });
    } finally {
      setBusy(false);
    }
  };
  const toggle = (id: string) => {
    setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
    setPartnerIds((l) => (picked.includes(id) ? l.filter((x) => options.partners.find((p) => p.id === x)?.owner !== id) : l));
  };
  const choice = options.partners.filter((p) => picked.includes(p.owner) && p.name.toLowerCase().includes(find.toLowerCase()));

  return (
    <Card>
      <CardHeader title="Send to" />
      <div className="mb-2 flex gap-2">
        <Button size="sm" variant="ghost" onClick={() => setPicked(groups.map((g) => g.id))}>Select all</Button>
        <Button size="sm" variant="ghost" onClick={() => { setPicked([]); setPartnerIds([]); }}>Select none</Button>
      </div>
      <div className="flex max-h-56 flex-col items-start gap-2 overflow-y-auto">
        {groups.map((g) => <Checkbox key={g.id} checked={picked.includes(g.id)} onChange={() => toggle(g.id)} label={`${g.name} (${g.n} ${g.n === 1 ? "partner" : "partners"})`} />)}
      </div>
      {picked.length > 0 && (
        <div className="mt-3 flex flex-col items-start gap-2 border-t border-stone-border pt-3">
          <Checkbox checked={some} onChange={() => setSome((s) => !s)} label="Only specific partners" />
          {some && (
            <>
              <SearchInput value={find} onChange={(e) => setFind(e.target.value)} onClear={() => setFind("")} placeholder="Find a partner" />
              <div className="flex max-h-44 flex-col items-start gap-2 overflow-y-auto">
                {choice.map((p) => <Checkbox key={p.id} checked={partnerIds.includes(p.id)} onChange={() => setPartnerIds((l) => (l.includes(p.id) ? l.filter((x) => x !== p.id) : [...l, p.id]))} label={p.name} />)}
                {!choice.length && <p className="text-xs text-warm-gray">No partners found.</p>}
              </div>
            </>
          )}
        </div>
      )}
      <div className="mt-3 flex flex-col items-start gap-2 border-t border-stone-border pt-3">
        <Checkbox checked={users} onChange={() => setUsers((v) => !v)} label="People who started the bot" />
        <Checkbox checked={channels} onChange={() => setChannels((v) => !v)} label="Their channels" />
        <p className="text-xs text-warm-gray">Telegram only lets a bot message people who have started it.</p>
      </div>
      <div className="mt-3 space-y-3 border-t border-stone-border pt-3">
        <SegmentedControl value={when} onChange={setWhen} items={[{ value: "now", label: "Send now" }, { value: "later", label: "Schedule" }]} />
        {when === "later" && <Field label={`Date and time (${APP_TZ_LABEL})`}><Input type="datetime-local" min={toZonedInput(new Date())} value={at} onChange={(e) => setAt(e.target.value)} /></Field>}
        <p className="text-sm" aria-live="polite">{now?.data ? <><b>{now.data.total}</b> recipients: {now.data.users} people, {now.data.channels} channels</> : <span className="text-warm-gray">{now?.error || (ready ? "Counting recipients..." : "Choose who to send to")}</span>}</p>
        <Button className="w-full" disabled={!!problem} title={problem || undefined} onClick={() => now?.data && setConfirm({ count: now.data, requestId: crypto.randomUUID() })}>{when === "later" ? "Review and schedule" : "Review and send"}</Button>
        {problem && <p className="text-xs text-warm-gray">{problem}</p>}
      </div>
      <Modal isOpen={!!confirm} title={`Send to ${confirm?.count.total ?? 0} recipients?`} description={time ? `Scheduled for ${fmtDateTime(time)}` : "Sending starts right away."} onClose={() => !busy && setConfirm(null)}
        footer={<><Button variant="secondary" disabled={busy} onClick={() => setConfirm(null)}>Go back</Button><Button loading={busy} onClick={send}>{time ? "Schedule" : "Send"} to {confirm?.count.total}</Button></>}>
        <p className="text-sm">{confirm?.count.users} people and {confirm?.count.channels} channels{files.length ? `, with ${files.length} ${files.length === 1 ? "file" : "files"}` : ""}.</p>
        <ul className="mt-2 max-h-28 overflow-y-auto text-xs text-warm-gray">{confirm?.count.groups.map((g) => <li key={g.id}>{g.name}: {g.n}</li>)}</ul>
        {text && <p className="mt-3 max-h-40 overflow-y-auto whitespace-pre-wrap rounded-lg bg-stone-canvas p-3 text-sm">{text}</p>}
      </Modal>
    </Card>
  );
}

interface Targets { groups: number; partners: number; primaryGroups: number; primaryPartners: number }

function AiSend({ text, limit, att, scope, setScope, promo, broker, onSent }: { text: string; limit: number; att: Attachments; scope: Scope; setScope: (s: Scope) => void; promo: boolean; broker: BrokerReach | null; onSent: () => void }) {
  const { showToast } = useToast();
  const [autoSend, setAutoSend] = useState(true);
  const [confirming, setConfirming] = useState(false);
  const [sending, setSending] = useState(false);
  const { data, error } = useApi<{ targets: Targets }>("/api/admin/telegram/broadcasts?page=1");
  const t = data?.targets;
  const reach = { groups: (scope === "primary" ? t?.primaryGroups : t?.groups) ?? 0, partners: (scope === "primary" ? t?.primaryPartners : t?.partners) ?? 0 };
  const noLink = promo && !!broker && broker.channels > 0 && broker.none === broker.channels;
  const problem = problemWith(text, limit, att) || (error ?? "") || (!t ? "Counting channels" : !reach.groups ? "No partner has a connected channel yet" : noLink ? "No Bynix link is set yet" : "");

  const send = async () => {
    setSending(true);
    try {
      const r = await api<{ deliveries: number }>("/api/admin/telegram/broadcasts", { body: { text, media: att.ids, autoSend, scope, promo } });
      showToast(
        r.deliveries > 0
          ? autoSend ? `Rewriting for ${r.deliveries} channels. Each one is posted as soon as it is ready.` : `Rewriting for ${r.deliveries} channels. Partners review each one before it is posted.`
          : "Saved, but no partner has a connected channel yet.",
        r.deliveries > 0 ? "success" : "info"
      );
      onSent();
    } catch (e) {
      showToast((e as Error).message, "error");
    } finally {
      setSending(false);
      setConfirming(false);
    }
  };

  return (
    <Card className="space-y-4">
      <CardHeader title="Send to" />
      <NativeSelect aria-label="Which channels" value={scope} onChange={(e) => setScope(e.target.value as Scope)}>
        <option value="all">All connected partner channels</option>
        <option value="primary">Only landing page channels</option>
      </NativeSelect>
      <div>
        <Checkbox checked={autoSend} onChange={setAutoSend} label="Send automatically" />
        <p className="mt-1 pl-6 text-xs text-warm-gray">Post right after the AI rewrite. Off: partners approve each message (unless they turned on auto-approve).</p>
      </div>
      <div className="space-y-3 border-t border-stone-border pt-3">
        <p className="text-sm" aria-live="polite"><b>{reach.groups}</b> {reach.groups === 1 ? "channel" : "channels"} of <b>{reach.partners}</b> {reach.partners === 1 ? "partner" : "partners"}</p>
        <Button className="w-full" disabled={!!problem || sending} loading={sending} title={problem || undefined} onClick={() => setConfirming(true)} icon={<Send className="size-4" aria-hidden="true" />}>
          {autoSend ? "Review and send" : "Create previews"}
        </Button>
        {problem && <p className="text-xs text-warm-gray">{problem}</p>}
      </div>
      <ConfirmDialog
        isOpen={confirming}
        title={promo ? (autoSend ? "Send the broker promo?" : "Create broker promo previews?") : autoSend ? "Send to all channels?" : "Create previews for all partners?"}
        message={
          promo
            ? `Each channel gets its own wording and Bynix link. ${autoSend ? `Every version is posted to ${reach.groups - (broker?.none ?? 0)} channels as soon as it is ready. This cannot be undone.` : "Partners review each one before it is posted."}`
            : autoSend
              ? `The message is rewritten for ${reach.groups} channels, a few seconds apart, and each version is posted as soon as it is ready. This cannot be undone.`
              : `A rewrite is generated for ${reach.groups} channels. Partners who have not turned on auto-approve must approve each one before it is posted.`
        }
        confirmLabel={autoSend ? "Send now" : "Create previews"}
        variant="primary"
        loading={sending}
        onConfirm={() => void send()}
        onCancel={() => setConfirming(false)}
      />
    </Card>
  );
}
