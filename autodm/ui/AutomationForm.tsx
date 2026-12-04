"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, ChevronLeft, ChevronRight, Plus, X } from "lucide-react";
import {
  Badge,
  Button,
  Card,
  Field,
  Input,
  NativeSelect,
  Switch,
  Textarea,
} from "@/components/admin/AdminPrimitives";
import { useToast } from "@/components/admin/Toast";
import { api } from "./api";
import { TRIGGER_LABEL } from "./AutomationsList";

interface Account { id: string; platform: string; username: string; status: string }
interface Features { triggers: { comment: boolean; story: boolean; dm_keyword: boolean }; publicReply: boolean }
interface Media { id: string; caption?: string; thumbnailUrl?: string; permalink?: string; timestamp?: string }
interface Form {
  accountId: string;
  name: string;
  triggerType: string;
  mediaId: string | null;
  mediaPermalink: string;
  mediaThumbnail: string;
  keywordList: string[];
  matchType: string;
  caseSensitive: boolean;
  dmMessage: string;
  dmButtons: { label: string; url: string }[];
  commentReplyVariants: string[];
  sendOncePerUser: boolean;
  captureEmail: boolean;
  startsAt: string;
  endsAt: string;
}

const EMPTY: Form = {
  accountId: "",
  name: "",
  triggerType: "comment",
  mediaId: null,
  mediaPermalink: "",
  mediaThumbnail: "",
  keywordList: [],
  matchType: "contains",
  caseSensitive: false,
  dmMessage: "",
  dmButtons: [],
  commentReplyVariants: [],
  sendOncePerUser: true,
  captureEmail: false,
  startsAt: "",
  endsAt: "",
};

const STEPS = ["Account", "Trigger", "Post", "Keywords", "Message", "Review"];
const controlDateCls =
  "h-9 w-full rounded-[6px] border border-stone-muted bg-pure-white px-3 text-sm text-ink-black outline-none focus-visible:border-blue-edge focus-visible:ring-2 focus-visible:ring-blue-signal/30";

const localInput = (iso?: string | null) =>
  iso ? new Date(new Date(iso).getTime() - new Date(iso).getTimezoneOffset() * 60000).toISOString().slice(0, 16) : "";

export function AutomationForm({ automationId }: { automationId?: string }) {
  const router = useRouter();
  const { showToast } = useToast();
  const [step, setStep] = useState(0);
  const [form, setForm] = useState<Form>(EMPTY);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [features, setFeatures] = useState<Features | null>(null);
  const [media, setMedia] = useState<Media[]>([]);
  const [mediaNext, setMediaNext] = useState<string | null>(null);
  const [mediaErr, setMediaErr] = useState("");
  const [kw, setKw] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [savedId, setSavedId] = useState<string | undefined>(automationId);
  const [checks, setChecks] = useState<{ ok: boolean; text: string }[] | null>(null);
  const set = <K extends keyof Form>(k: K, v: Form[K]) => setForm((f) => ({ ...f, [k]: v }));

  useEffect(() => {
    void (async () => {
      const [a, f] = await Promise.all([api<{ accounts: Account[] }>("accounts"), api<{ features: Features }>("features")]);
      setAccounts((a.data.accounts ?? []).filter((x) => x.status === "active"));
      setFeatures(f.data.features ?? null);
      if (automationId) {
        const r = await api<{ automation: Form & { startsAt: string | null; endsAt: string | null; mediaId: string | null } }>(
          `automations/${automationId}`
        );
        if (r.ok) {
          const x = r.data.automation;
          setForm({
            ...EMPTY,
            ...x,
            mediaPermalink: x.mediaPermalink ?? "",
            mediaThumbnail: x.mediaThumbnail ?? "",
            startsAt: localInput(x.startsAt),
            endsAt: localInput(x.endsAt),
          });
        } else setError(r.data.error ?? "Could not load the automation");
      } else if ((a.data.accounts ?? []).length === 1) {
        setForm((s) => ({ ...s, accountId: a.data.accounts![0].id }));
      }
    })();
  }, [automationId]);

  const loadMedia = useCallback(
    async (after?: string) => {
      if (!form.accountId) return;
      setMediaErr("");
      const r = await api<{ items: Media[]; next: string | null }>(
        `media?accountId=${form.accountId}${after ? `&after=${encodeURIComponent(after)}` : ""}`
      );
      if (!r.ok) return setMediaErr(r.data.error ?? "Could not load posts");
      setMedia((m) => (after ? [...m, ...(r.data.items ?? [])] : r.data.items ?? []));
      setMediaNext(r.data.next ?? null);
    },
    [form.accountId]
  );

  useEffect(() => {
    if (step === 2 && form.triggerType === "comment" && form.accountId && media.length === 0) {
      void loadMedia();
    }
  }, [step, form.triggerType, form.accountId, media.length, loadMedia]);

  const flagOn = (t: string) =>
    !features ? true : t === "comment" ? features.triggers.comment : t.startsWith("story") ? features.triggers.story : features.triggers.dm_keyword;
  const needsKeywords = form.triggerType === "comment" || form.triggerType === "dm_keyword";
  const visible = useMemo(
    () =>
      STEPS.map((s, i) => ({ s, i })).filter(
        ({ i }) => !(i === 2 && form.triggerType !== "comment") && !(i === 3 && !needsKeywords)
      ),
    [form.triggerType, needsKeywords]
  );
  const pos = visible.findIndex((v) => v.i === step);
  const go = (d: 1 | -1) => setStep(visible[Math.min(visible.length - 1, Math.max(0, pos + d))].i);

  const addKw = () => {
    const items = kw
      .split(/[,\n]/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (items.length) set("keywordList", [...new Set([...form.keywordList, ...items])].slice(0, 20));
    setKw("");
  };
  const payload = () => ({
    ...form,
    mediaId: form.triggerType === "comment" ? form.mediaId : null,
    startsAt: form.startsAt ? new Date(form.startsAt).toISOString() : null,
    endsAt: form.endsAt ? new Date(form.endsAt).toISOString() : null,
  });

  const save = async (): Promise<string | null> => {
    setSaving(true);
    setError("");
    const r = await api<{ automation: { id: string } }>(savedId ? `automations/${savedId}` : "automations", {
      method: savedId ? "PUT" : "POST",
      body: payload(),
    });
    setSaving(false);
    if (!r.ok) {
      setError(r.data.error ?? "Could not save");
      return null;
    }
    setSavedId(r.data.automation.id);
    return r.data.automation.id;
  };
  const saveDraft = async () => {
    const id = await save();
    if (id) {
      showToast("Saved");
      router.push("/autodm/automations");
    }
  };
  const test = async () => {
    const id = await save();
    if (!id) return;
    const r = await api<{ checks: { ok: boolean; text: string }[] }>(`automations/${id}/test`, { method: "POST", body: {} });
    setChecks(r.data.checks ?? null);
    if (!r.ok) setError(r.data.error ?? "Test failed");
  };
  const activate = async () => {
    const id = await save();
    if (!id) return;
    const r = await api(`automations/${id}/activate`, { method: "POST" });
    if (!r.ok) return setError(r.data.error ?? "Could not activate");
    showToast("Automation is live");
    router.push("/autodm/automations");
  };

  const preview = form.dmMessage.replace(/\{\{\s*username\s*\}\}/gi, "@username").replace(/\{\{\s*first_?name\s*\}\}/gi, "there");

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      {/* Stepper */}
      <ol className="flex flex-wrap items-center gap-2 text-xs">
        {visible.map(({ s, i }, n) => {
          const isCurrent = i === step;
          const isDone = n < pos;
          return (
            <li
              key={s}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-normal ${
                isCurrent
                  ? "border-soot bg-soot font-medium text-pure-white"
                  : isDone
                  ? "border-blue-edge/35 bg-blue-wash/60 text-ink-black"
                  : "border-stone-border bg-pure-white text-warm-gray"
              }`}
            >
              {isDone && <Check className="size-3 text-blue-edge" strokeWidth={2} aria-hidden="true" />}
              <span>{n + 1}. {s}</span>
            </li>
          );
        })}
      </ol>

      <Card className="space-y-5">
        {step === 0 && (
          <>
            <Field label="Automation name" required>
              <Input value={form.name} maxLength={80} onChange={(e) => set("name", e.target.value)} placeholder="e.g. Free guide – comment GUIDE" />
            </Field>
            <Field label="Account" required hint={accounts.length === 0 ? "No connected account" : undefined}>
              <NativeSelect value={form.accountId} disabled={Boolean(automationId)} onChange={(e) => set("accountId", e.target.value)}>
                <option value="">Select an account…</option>
                {accounts.map((a) => (
                  <option key={a.id} value={a.id}>
                    @{a.username} ({a.platform})
                  </option>
                ))}
              </NativeSelect>
            </Field>
          </>
        )}

        {step === 1 && (
          <div className="space-y-2.5">
            <div className="text-sm font-semibold text-ink">What should start this automation?</div>
            {Object.entries(TRIGGER_LABEL).map(([k, label]) => (
              <label
                key={k}
                className={`flex cursor-pointer items-start gap-3 rounded-[10px] border p-3.5 text-sm transition ${
                  form.triggerType === k ? "border-blue-edge bg-blue-wash/35" : "border-stone-border bg-pure-white hover:bg-stone-canvas"
                } ${flagOn(k) ? "" : "opacity-50"}`}
              >
                <input
                  type="radio"
                  name="trigger"
                  className="mt-1 accent-blue-signal"
                  checked={form.triggerType === k}
                  disabled={!flagOn(k)}
                  onChange={() => {
                    set("triggerType", k);
                    if (k === "dm_default" || k === "story_mention") set("matchType", "any");
                  }}
                />
                <span>
                  <span className="font-semibold text-ink">{label}</span>
                  {!flagOn(k) && <span className="ml-2 text-xs font-medium text-down">Disabled by the administrator</span>}
                  <span className="mt-0.5 block text-xs text-mute">
                    {k === "comment"
                      ? "Sends a private reply (one per comment, within 7 days)."
                      : k === "dm_default"
                      ? "Replies to a DM that matches no keyword, within 24 hours."
                      : k === "story_mention"
                      ? "Replies when someone mentions you in their story, within 24 hours."
                      : "Replies within 24 hours of their message."}
                  </span>
                </span>
              </label>
            ))}
          </div>
        )}

        {step === 2 && (
          <div className="space-y-3">
            <div className="text-sm font-semibold text-ink">Which post or reel?</div>
            <label className="flex cursor-pointer items-center gap-2 text-sm text-ink">
              <input
                type="radio"
                className="accent-primary-600"
                checked={!form.mediaId}
                onChange={() => {
                  set("mediaId", null);
                  set("mediaPermalink", "");
                  set("mediaThumbnail", "");
                }}
              />
              All posts and reels
            </label>
            {mediaErr && <div className="text-xs font-medium text-down">{mediaErr}</div>}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {media.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    set("mediaId", m.id);
                    set("mediaPermalink", m.permalink ?? "");
                    set("mediaThumbnail", m.thumbnailUrl ?? "");
                  }}
                  className={`overflow-hidden rounded-[10px] border text-left text-xs transition ${
                    form.mediaId === m.id ? "border-blue-edge ring-2 ring-blue-wash" : "border-stone-border hover:border-stone-muted"
                  }`}
                >
                  {m.thumbnailUrl ? (
                    <img src={m.thumbnailUrl} alt="" className="aspect-square w-full object-cover" />
                  ) : (
                    <div className="flex aspect-square items-center justify-center bg-bg-alt text-mute">No preview</div>
                  )}
                  <div className="line-clamp-2 p-2 text-mute">{m.caption || "(no caption)"}</div>
                </button>
              ))}
            </div>
            {mediaNext && (
              <Button size="sm" variant="secondary" onClick={() => loadMedia(mediaNext)}>
                Load more
              </Button>
            )}
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4">
            <Field label="Match type">
              <NativeSelect value={form.matchType} onChange={(e) => set("matchType", e.target.value)}>
                <option value="contains">Message contains a keyword</option>
                <option value="exact">Message is exactly a keyword</option>
                <option value="any">Any message</option>
              </NativeSelect>
            </Field>
            {form.matchType !== "any" && (
              <Field label="Keywords" hint="Press Enter or comma to add. Up to 20.">
                <div className="flex gap-2">
                  <Input
                    value={kw}
                    onChange={(e) => setKw(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === ",") {
                        e.preventDefault();
                        addKw();
                      }
                    }}
                    placeholder="GUIDE"
                  />
                  <Button variant="secondary" onClick={addKw} icon={<Plus className="size-4" strokeWidth={1.75} aria-hidden="true" />}>
                    Add
                  </Button>
                </div>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {form.keywordList.map((k) => (
                    <Badge key={k} variant="accent">
                      <span>{k}</span>
                      <button
                        type="button"
                        aria-label={`Remove ${k}`}
                        onClick={() => set("keywordList", form.keywordList.filter((x) => x !== k))}
                        className="ml-0.5 rounded-full hover:text-ink"
                      >
                        <X className="size-3" strokeWidth={2} aria-hidden="true" />
                      </button>
                    </Badge>
                  ))}
                </div>
              </Field>
            )}
            <Switch checked={form.caseSensitive} onChange={(v) => set("caseSensitive", v)} label="Case sensitive" />
          </div>
        )}

        {step === 4 && (
          <div className="space-y-5">
            <Field label="Direct message" required hint={`${form.dmMessage.length}/${form.dmButtons.length ? 600 : 900}`}>
              <Textarea
                rows={5}
                value={form.dmMessage}
                onChange={(e) => set("dmMessage", e.target.value)}
                placeholder="Hey {{username}}! Here is the link you asked for."
              />
              <div className="mt-1 text-xs text-faint">Variables: {"{{username}}"} (only when Instagram provides it; otherwise &quot;there&quot;).</div>
            </Field>

            <div className="space-y-2.5">
              <div className="text-sm font-semibold text-ink">Buttons (max 3, https links only)</div>
              {form.dmButtons.map((b, i) => (
                <div key={i} className="flex gap-2">
                  <Input
                    value={b.label}
                    maxLength={20}
                    placeholder="Label"
                    onChange={(e) => set("dmButtons", form.dmButtons.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))}
                  />
                  <Input
                    value={b.url}
                    placeholder="https://…"
                    onChange={(e) => set("dmButtons", form.dmButtons.map((x, j) => (j === i ? { ...x, url: e.target.value } : x)))}
                  />
                  <button
                    type="button"
                    aria-label="Remove button"
                    onClick={() => set("dmButtons", form.dmButtons.filter((_, j) => j !== i))}
                    className="inline-flex size-10 shrink-0 items-center justify-center rounded-lg text-down hover:bg-down-bg"
                  >
                    <X className="size-4" strokeWidth={1.75} aria-hidden="true" />
                  </button>
                </div>
              ))}
              {form.dmButtons.length < 3 && (
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => set("dmButtons", [...form.dmButtons, { label: "", url: "" }])}
                  icon={<Plus className="size-3.5" strokeWidth={1.75} aria-hidden="true" />}
                >
                  Add button
                </Button>
              )}
            </div>

            {form.triggerType === "comment" && features?.publicReply && (
              <Field label="Public reply under the comment (optional)" hint="One random variant per comment, max 5">
                <Textarea
                  rows={3}
                  value={form.commentReplyVariants.join("\n")}
                  onChange={(e) => set("commentReplyVariants", e.target.value.split("\n").slice(0, 5))}
                  placeholder={"Check your DMs!\nJust sent you the link"}
                />
              </Field>
            )}

            <Switch
              checked={form.captureEmail}
              onChange={(v) => set("captureEmail", v)}
              label="Ask for an email address"
              description="Adds a line asking them to reply with their email. Their next message is validated and saved to the lead."
            />
            <Switch
              checked={form.sendOncePerUser}
              onChange={(v) => set("sendOncePerUser", v)}
              label="Send only once per person"
              description="Recommended. Prevents repeat DMs to the same person for this automation."
            />

            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Start (optional)">
                <input type="datetime-local" className={controlDateCls} value={form.startsAt} onChange={(e) => set("startsAt", e.target.value)} />
              </Field>
              <Field label="End (optional)">
                <input type="datetime-local" className={controlDateCls} value={form.endsAt} onChange={(e) => set("endsAt", e.target.value)} />
              </Field>
            </div>

            {/* Canvas Preview */}
            <div className="portal-canvas-dots rounded-[10px] border border-stone-border bg-stone-canvas p-4">
              <div className="mb-2 text-[10px] font-medium uppercase tracking-[0.06em] text-warm-gray">DM Preview</div>
              <div className="max-w-xs whitespace-pre-wrap rounded-[10px] rounded-bl-sm border border-stone-border bg-pure-white p-3.5 text-sm text-ink-black shadow-seline-md">
                {preview || "Your message appears here"}
                {form.captureEmail ? "\n\nReply to this message with your email address and we'll send it over." : ""}
              </div>
              {form.dmButtons
                .filter((b) => b.label)
                .map((b, i) => (
                  <div
                    key={i}
                    className="mt-1.5 max-w-xs rounded-full border border-blue-edge/35 bg-blue-wash/60 p-2 text-center text-sm font-medium text-ink-black"
                  >
                    {b.label}
                  </div>
                ))}
            </div>
          </div>
        )}

        {step === 5 && (
          <div className="space-y-4 text-sm">
            <div className="grid gap-3 rounded-xl border border-hairline bg-bg/50 p-4 sm:grid-cols-2">
              <div><span className="text-mute">Name:</span> <span className="font-medium text-ink">{form.name}</span></div>
              <div><span className="text-mute">Trigger:</span> <span className="font-medium text-ink">{TRIGGER_LABEL[form.triggerType]}</span></div>
              <div><span className="text-mute">Scope:</span> <span className="font-medium text-ink">{form.triggerType === "comment" ? (form.mediaId ? "One post/reel" : "All posts") : "—"}</span></div>
              <div><span className="text-mute">Keywords:</span> <span className="font-medium text-ink">{form.matchType === "any" ? "Any message" : form.keywordList.join(", ") || "—"}</span></div>
            </div>
            <div className="rounded-xl border border-hairline bg-bg/60 p-3.5 text-xs text-mute">
              Rules enforced automatically: replies only go to people who interacted first; one private reply per comment within 7 days; DM replies within 24 hours of the person&apos;s last message; once per person unless you turn that off.
            </div>
            {checks && (
              <ul className="space-y-1.5 rounded-xl border border-hairline bg-card p-3.5 text-xs">
                {checks.map((c, i) => (
                  <li key={i} className={`flex items-center gap-2 font-medium ${c.ok ? "text-up" : "text-down"}`}>
                    {c.ok ? <Check className="size-3.5 shrink-0" strokeWidth={2} aria-hidden="true" /> : <X className="size-3.5 shrink-0" strokeWidth={2} aria-hidden="true" />}
                    <span>{c.text}</span>
                  </li>
                ))}
              </ul>
            )}
            <div className="flex flex-wrap gap-2">
              <Button variant="secondary" onClick={test} loading={saving}>Save &amp; check</Button>
              <Button variant="soft" onClick={saveDraft} loading={saving}>Save as draft</Button>
              <Button onClick={activate} loading={saving}>Save &amp; activate</Button>
            </div>
          </div>
        )}

        {error && (
          <div role="alert" className="rounded-xl border border-down-border bg-down-bg p-3 text-sm font-medium text-down">
            {error}
          </div>
        )}

        <div className="flex justify-between border-t border-hairline pt-4">
          <Button
            variant="ghost"
            onClick={() => (pos === 0 ? router.push("/autodm/automations") : go(-1))}
            icon={<ChevronLeft className="size-4" strokeWidth={1.75} aria-hidden="true" />}
          >
            {pos === 0 ? "Cancel" : "Back"}
          </Button>
          {pos < visible.length - 1 && (
            <Button
              disabled={
                (step === 0 && (!form.name.trim() || !form.accountId)) ||
                (step === 1 && !flagOn(form.triggerType)) ||
                (step === 4 && !form.dmMessage.trim())
              }
              onClick={() => go(1)}
            >
              <span>Next</span>
              <ChevronRight className="size-4" strokeWidth={1.75} aria-hidden="true" />
            </Button>
          )}
        </div>
      </Card>
    </div>
  );
}
