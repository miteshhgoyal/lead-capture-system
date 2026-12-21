"use client";

import { useMemo, useState, type ChangeEvent } from "react";
import { Copy, Download, ExternalLink, Upload } from "lucide-react";
import { Badge, Button, Field, Textarea } from "@/components/admin/AdminPrimitives";
import { Drawer } from "@/components/admin/Drawer";
import { useToast } from "@/components/admin/Toast";
import { csvLine } from "@/autodm/csv";
import { BULK_MAX_CHARS, BULK_MAX_ROWS, parseBulkPartners, type BulkResultRow } from "@/lib/partner-bulk";

const SAMPLE = `name,email,phone,telegram
Aman Singh,aman@example.com,9876543210,https://t.me/amansingh
Riya Shah,riya@example.com,+919812345678,`;

function downloadCsv(filename: string, text: string) {
  const url = URL.createObjectURL(new Blob(["\uFEFF" + text], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Paste or upload a CSV, preview it, create the partners, then hand back every page link. */
export function BulkPartnersDrawer({ isOpen, onClose, onCreated }: { isOpen: boolean; onClose: () => void; onCreated: () => void }) {
  const { showToast } = useToast();
  const [csv, setCsv] = useState("");
  const [saving, setSaving] = useState(false);
  const [results, setResults] = useState<BulkResultRow[] | null>(null);

  const { rows, error } = useMemo(() => parseBulkPartners(csv), [csv]);
  const validCount = rows.filter((r) => !r.error).length;
  const noTelegram = rows.filter((r) => !r.error && !r.telegramLink).length;

  const created = results?.filter((r) => r.status === "created") ?? [];
  const failed = results?.filter((r) => r.status === "failed") ?? [];

  const reset = () => {
    setCsv("");
    setResults(null);
  };

  const close = () => {
    if (saving) return;
    if (results) reset();
    onClose();
  };

  const handleFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = ""; // lets the same file be picked again after a fix
    if (!file) return;
    if (/\.xlsx?$/i.test(file.name)) return showToast("Save the sheet as CSV first, or paste the cells here.", "error");
    if (file.size > BULK_MAX_CHARS * 3) return showToast("That file is too large.", "error");
    try {
      setCsv(await file.text());
    } catch {
      showToast("Could not read that file", "error");
    }
  };

  const submit = async () => {
    setSaving(true);
    try {
      const res = await fetch("/api/admin/partners/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ csv }),
      });
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string; results?: BulkResultRow[]; created?: number };
      if (!res.ok || !data.ok || !data.results) {
        showToast(data.error || "Failed to create partners", "error");
        return;
      }
      setResults(data.results);
      if (data.created) {
        showToast(`${data.created} partner${data.created === 1 ? "" : "s"} created`, "success");
        onCreated();
      } else {
        showToast("No partners were created", "error");
      }
    } catch {
      showToast("Network error. Check the partner list before trying again.", "error");
      onCreated();
    } finally {
      setSaving(false);
    }
  };

  const copy = async (text: string, message: string) => {
    try {
      await navigator.clipboard.writeText(text);
      showToast(message, "success");
    } catch {
      showToast("Could not copy", "error");
    }
  };

  const downloadResults = () =>
    downloadCsv(
      "partner-links.csv",
      [
        csvLine(["name", "email", "link", "status", "note"]),
        ...(results ?? []).map((r) => csvLine([r.name, r.email, r.url ?? "", r.status, r.error ?? (r.telegramMissing ? "Telegram not set" : "")])),
      ].join("\r\n")
    );

  return (
    <Drawer
      isOpen={isOpen}
      onClose={close}
      title={results ? "Partner links" : "Bulk add partners"}
      description={results ? `${created.length} created, ${failed.length} skipped` : `Up to ${BULK_MAX_ROWS} at a time. Telegram can be left blank and added later.`}
      footer={
        results ? (
          <>
            <Button variant="secondary" onClick={reset}>
              Add more
            </Button>
            <Button onClick={close}>Done</Button>
          </>
        ) : (
          <>
            <Button variant="secondary" onClick={close} disabled={saving}>
              Cancel
            </Button>
            <Button onClick={submit} loading={saving} disabled={!validCount}>
              {validCount ? `Create ${validCount} partner${validCount === 1 ? "" : "s"}` : "Create partners"}
            </Button>
          </>
        )
      }
    >
      {results ? (
        <div className="space-y-5">
          {created.length > 0 && (
            <>
              <div className="flex flex-wrap gap-2">
                <Button
                  size="sm"
                  onClick={() => copy(created.map((r) => r.url).join("\n"), "All links copied")}
                  icon={<Copy className="size-3.5" strokeWidth={1.5} aria-hidden="true" />}
                >
                  Copy all links
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => copy(created.map((r) => `${r.name}: ${r.url}`).join("\n"), "Names and links copied")}
                >
                  Copy with names
                </Button>
                <Button size="sm" variant="secondary" onClick={downloadResults} icon={<Download className="size-3.5" strokeWidth={1.5} aria-hidden="true" />}>
                  Download CSV
                </Button>
              </div>
              <ul className="divide-y divide-stone-border rounded-[10px] border border-stone-border">
                {created.map((r) => (
                  <li key={r.line} className="flex items-center gap-2 px-3 py-2.5">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 text-sm font-medium text-ink-black">
                        <span className="truncate">{r.name}</span>
                        {r.telegramMissing && (
                          <Badge variant="warn" className="shrink-0 whitespace-nowrap">
                            No Telegram
                          </Badge>
                        )}
                      </div>
                      <div className="break-all font-mono text-xs text-warm-gray">{r.url}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => copy(r.url ?? "", "Link copied")}
                      aria-label={`Copy link for ${r.name}`}
                      className="rounded-full p-2 text-warm-gray hover:bg-stone-canvas hover:text-ink-black"
                    >
                      <Copy className="size-4" strokeWidth={1.35} aria-hidden="true" />
                    </button>
                    <a
                      href={r.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Open page for ${r.name}`}
                      className="rounded-full p-2 text-warm-gray hover:bg-stone-canvas hover:text-ink-black"
                    >
                      <ExternalLink className="size-4" strokeWidth={1.35} aria-hidden="true" />
                    </a>
                  </li>
                ))}
              </ul>
            </>
          )}
          {failed.length > 0 && (
            <div>
              <h3 className="text-sm font-medium text-ink-black">Skipped rows</h3>
              <ul className="mt-2 space-y-1 text-xs text-down">
                {failed.map((r) => (
                  <li key={r.line} className="break-words">
                    Row {r.line}
                    {r.name && ` (${r.name})`}: {r.error}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex h-8 cursor-pointer items-center gap-2 rounded-lg border border-stone-border bg-pure-white px-3.5 text-xs font-medium text-ink-black transition focus-within:ring-2 focus-within:ring-blue-signal hover:bg-stone-canvas">
              <Upload className="size-3.5" strokeWidth={1.5} aria-hidden="true" />
              Upload CSV
              <input type="file" accept=".csv,.tsv,.txt,text/csv" onChange={handleFile} disabled={saving} className="sr-only" />
            </label>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => downloadCsv("partners-sample.csv", SAMPLE)}
              icon={<Download className="size-3.5" strokeWidth={1.5} aria-hidden="true" />}
            >
              Sample CSV
            </Button>
          </div>

          <Field label="Or paste rows" hint="name, email, phone, telegram">
            <Textarea
              rows={10}
              value={csv}
              onChange={(e) => setCsv(e.target.value)}
              disabled={saving}
              placeholder={SAMPLE}
              spellCheck={false}
              className="font-mono text-xs"
            />
          </Field>
          <p className="text-xs text-warm-gray">Numbers without a country code are saved as +91.</p>

          {error && <p className="text-sm font-medium text-down">{error}</p>}

          {rows.length > 0 && (
            <div className="space-y-2">
              <p className="text-sm text-ink-black">
                {validCount} ready
                {rows.length > validCount && `, ${rows.length - validCount} will be skipped`}
                {noTelegram > 0 && `, ${noTelegram} without Telegram`}
              </p>
              <ul className="max-h-72 divide-y divide-stone-border overflow-y-auto rounded-[10px] border border-stone-border text-xs">
                {rows.map((r) => (
                  <li key={r.line} className="px-3 py-2">
                    <div className="font-medium text-ink-black">
                      {r.line}. {r.name || "(no name)"}
                    </div>
                    <div className="break-all text-warm-gray">
                      {[r.email, r.phoneNumber ? `${r.phoneCountryCode} ${r.phoneNumber}` : r.phone, r.telegramLink].filter(Boolean).join(" · ")}
                    </div>
                    {r.error && <div className="font-medium text-down">{r.error}</div>}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </Drawer>
  );
}
