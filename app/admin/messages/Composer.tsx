"use client";

import { ImagePlus, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Button, Card, CardHeader, Checkbox, Field, Input, Modal, SearchInput, SegmentedControl, Textarea } from "@/components/admin/AdminPrimitives";
import { useToast } from "@/components/admin/Toast";
import { api, type Options } from "@/components/hub/kit";
import { APP_TZ_LABEL, fmtDateTime, fromZonedInput, toZonedInput } from "@/lib/app-time";
import { MAX_CAPTION, MEDIA_TYPES, mediaProblem, PART_BYTES } from "@/lib/telegram/media-rules";

const MAX_TEXT = 3500;
interface Attached { key: string; file: File; url: string; id: string | null; progress: number; error: string }
interface Count { total: number; users: number; channels: number; groups: { id: string; name: string; n: number }[] }

async function upload(file: File, onProgress: (n: number) => void): Promise<string> {
  const { id, parts } = await api<{ id: string; parts: number }>("/api/admin/messaging/media", { body: { name: file.name, type: file.type, size: file.size } });
  for (let n = 0; n < parts; n++) {
    const body = await file.slice(n * PART_BYTES, (n + 1) * PART_BYTES).arrayBuffer();
    for (let attempt = 1; ; attempt++) {
      const res = await fetch(`/api/admin/messaging/media/${id}?part=${n}`, { method: "PUT", headers: { "Content-Type": "application/octet-stream" }, body }).catch(() => null);
      if (res?.ok) break;
      const error = ((await res?.json().catch(() => null)) as { error?: string } | null)?.error;
      if (attempt >= 3 || (res && res.status < 500)) throw new Error(error || "Upload failed. Check your connection.");
    }
    onProgress(Math.round(((n + 1) / parts) * 100));
  }
  return id;
}

export function Composer({ options, onDone }: { options: Options; onDone: () => void }) {
  const { showToast } = useToast();
  const all = options.viewer.all;
  const groups = useMemo(() => {
    const n = (id: string) => options.partners.filter((p) => p.owner === id).length;
    const list = options.subadmins.map((s) => ({ id: s.id, name: `${s.name}: users`, n: n(s.id) }));
    return all ? [...list, { id: "admin", name: "Admin's own users", n: n("admin") }, { id: "self", name: "Self-registered users", n: n("self") }] : list;
  }, [options, all]);
  const [text, setText] = useState("");
  const [picked, setPicked] = useState<string[]>([]);
  const [partnerIds, setPartnerIds] = useState<string[]>([]);
  const [some, setSome] = useState(false);
  const [find, setFind] = useState("");
  const [users, setUsers] = useState(true);
  const [channels, setChannels] = useState(true);
  const [when, setWhen] = useState<"now" | "later">("now");
  const [at, setAt] = useState("");
  const [files, setFiles] = useState<Attached[]>([]);
  const [drag, setDrag] = useState(false);
  const [count, setCount] = useState<{ key: string; data: Count | null; error: string } | null>(null);
  const [confirm, setConfirm] = useState<{ count: Count; requestId: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const urls = useRef(new Set<string>());
  useEffect(() => {
    const set = urls.current;
    return () => set.forEach((u) => URL.revokeObjectURL(u));
  }, []);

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

  const add = (list: File[]) => {
    if (!list.length) return;
    const problem = mediaProblem([...files.map((f) => f.file), ...list].map((f) => ({ type: f.type, size: f.size })));
    if (problem) return showToast(problem, "error");
    const fresh = list.map((file) => {
      const url = URL.createObjectURL(file);
      urls.current.add(url);
      return { key: crypto.randomUUID(), file, url, id: null, progress: 0, error: "" };
    });
    setFiles((f) => [...f, ...fresh]);
    const patch = (k: string, p: Partial<Attached>) => setFiles((f) => f.map((x) => (x.key === k ? { ...x, ...p } : x)));
    void (async () => {
      for (const f of fresh) await upload(f.file, (progress) => patch(f.key, { progress })).then((id) => patch(f.key, { id }), (e: Error) => patch(f.key, { error: e.message }));
    })();
  };
  const onPaste = (e: React.ClipboardEvent) => {
    const list = [...e.clipboardData.files];
    if (!list.length) return;
    e.preventDefault();
    add(list);
  };

  const limit = files.length ? MAX_CAPTION : MAX_TEXT;
  const time = when === "later" ? fromZonedInput(at) : null;
  const uploading = files.some((f) => !f.id && !f.error);
  const problem = !text.trim() && !files.length ? "Write a message or attach a file"
    : text.length > limit ? `Shorten the text to ${limit} characters`
    : files.some((f) => f.error) ? "Remove the file that failed to upload"
    : uploading ? "Files are still uploading"
    : !ready ? "Choose who to send to"
    : when === "later" && !time ? "Choose a date and time"
    : !now ? "Counting recipients" : now.error || (!now.data?.total ? "Nobody to send to" : "");

  const send = async () => {
    if (!confirm) return;
    setBusy(true);
    try {
      await api("/api/admin/messaging/messages", { body: { text, media: files.map((f) => f.id), audience, scheduledAt: time ? time.toISOString() : null, expected: confirm.count.total, confirm: true, requestId: confirm.requestId } });
      showToast(time ? "Message scheduled" : "Sending has started", "success");
      setConfirm(null);
      setText("");
      setFiles([]);
      onDone();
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
    <div className="grid items-start gap-4 lg:grid-cols-2">
      <Card>
        <CardHeader title="Message" />
        <div onPaste={onPaste} onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)} onDrop={(e) => { e.preventDefault(); setDrag(false); add([...e.dataTransfer.files]); }}
          className={`space-y-3 rounded-xl ${drag ? "outline-2 outline-offset-4 outline-dashed outline-blue-signal" : ""}`}>
          <Field label="Text" hint={`${text.length} of ${limit}. You can use {name}, {partner}, {page} and {bynix}.`} error={text.length > limit ? `Up to ${limit} characters${files.length ? " with files attached" : ""}` : undefined}>
            <Textarea rows={8} value={text} onChange={(e) => setText(e.target.value)} placeholder="Write your message" />
          </Field>
          {files.length > 0 && (
            <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4">
              {files.map((f) => (
                <li key={f.key} className="relative overflow-hidden rounded-lg border border-stone-border bg-stone-canvas">
                  {MEDIA_TYPES[f.file.type] === "video" ? <video src={f.url} muted playsInline preload="metadata" className="aspect-square w-full object-cover" /> : (
                    <img src={f.url} alt={f.file.name} className="aspect-square w-full object-cover" />
                  )}
                  <button type="button" aria-label={`Remove ${f.file.name}`} onClick={() => setFiles((l) => l.filter((x) => x.key !== f.key))} className="absolute right-1 top-1 grid size-7 place-items-center rounded-full bg-ink-black/70 text-pure-white"><X className="size-4" /></button>
                  <p className={`truncate px-2 py-1 text-xs ${f.error ? "text-red-600" : "text-warm-gray"}`} title={f.error || f.file.name}>{f.error || (f.id ? "Ready" : `${f.progress}%`)}</p>
                </li>
              ))}
            </ul>
          )}
          <input ref={input} type="file" multiple hidden accept={Object.keys(MEDIA_TYPES).join(",")} onChange={(e) => { add([...(e.target.files ?? [])]); e.target.value = ""; }} />
          <div className="flex flex-wrap items-center gap-3">
            <Button variant="secondary" icon={<ImagePlus className="size-4" />} onClick={() => input.current?.click()}>Add photos or videos</Button>
            <span className="text-xs text-warm-gray">Or paste or drop them here. Up to 10 files, 48 MB in total.</span>
          </div>
        </div>
      </Card>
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
      </Card>
      <Modal isOpen={!!confirm} title={`Send to ${confirm?.count.total ?? 0} recipients?`} description={time ? `Scheduled for ${fmtDateTime(time)}` : "Sending starts right away."} onClose={() => !busy && setConfirm(null)}
        footer={<><Button variant="secondary" disabled={busy} onClick={() => setConfirm(null)}>Go back</Button><Button loading={busy} onClick={send}>{time ? "Schedule" : "Send"} to {confirm?.count.total}</Button></>}>
        <p className="text-sm">{confirm?.count.users} people and {confirm?.count.channels} channels{files.length ? `, with ${files.length} ${files.length === 1 ? "file" : "files"}` : ""}.</p>
        <ul className="mt-2 max-h-28 overflow-y-auto text-xs text-warm-gray">{confirm?.count.groups.map((g) => <li key={g.id}>{g.name}: {g.n}</li>)}</ul>
        {text && <p className="mt-3 max-h-40 overflow-y-auto whitespace-pre-wrap rounded-lg bg-stone-canvas p-3 text-sm">{text}</p>}
      </Modal>
    </div>
  );
}
