"use client";

import { ImagePlus, X } from "lucide-react";
import { useEffect, useRef, useState, type ClipboardEvent, type DragEvent } from "react";
import { Button } from "@/components/admin/AdminPrimitives";
import { useToast } from "@/components/admin/Toast";
import { api } from "@/components/hub/kit";
import { MEDIA_TYPES, mediaProblem, PART_BYTES } from "@/lib/telegram/media-rules";

interface Attached { key: string; file: File; url: string; id: string | null; progress: number; error: string }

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

/** Photos and videos of a message being written: picked, pasted or dropped, and uploaded right away. */
export function useAttachments() {
  const { showToast } = useToast();
  const [files, setFiles] = useState<Attached[]>([]);
  const [drag, setDrag] = useState(false);
  const urls = useRef(new Set<string>());
  useEffect(() => {
    const set = urls.current;
    return () => set.forEach((u) => URL.revokeObjectURL(u));
  }, []);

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

  return {
    files,
    add,
    remove: (key: string) => setFiles((l) => l.filter((x) => x.key !== key)),
    clear: () => setFiles([]),
    ids: files.flatMap((f) => (f.id ? [f.id] : [])),
    /** Why the message can't be sent yet. */
    problem: files.some((f) => f.error) ? "Remove the file that failed to upload" : files.some((f) => !f.id) ? "Files are still uploading" : "",
    /** Spread on the box around the text field: paste and drop work anywhere in it. */
    zone: {
      onPaste: (e: ClipboardEvent) => {
        const list = [...e.clipboardData.files];
        // Word and Excel put a picture of the copied text on the clipboard: paste the text then.
        if (!list.length || e.clipboardData.types.includes("text/rtf")) return;
        e.preventDefault();
        add(list);
      },
      onDragOver: (e: DragEvent) => {
        e.preventDefault();
        setDrag(true);
      },
      onDragLeave: () => setDrag(false),
      onDrop: (e: DragEvent) => {
        e.preventDefault();
        setDrag(false);
        add([...e.dataTransfer.files]);
      },
      className: `space-y-3 rounded-xl ${drag ? "outline-2 outline-offset-4 outline-dashed outline-blue-signal" : ""}`,
    },
  };
}

export function AttachmentPicker({ att }: { att: ReturnType<typeof useAttachments> }) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <>
      {att.files.length > 0 && (
        <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4">
          {att.files.map((f) => (
            <li key={f.key} className="relative overflow-hidden rounded-lg border border-stone-border bg-stone-canvas">
              {MEDIA_TYPES[f.file.type] === "video" ? (
                <video src={f.url} muted playsInline preload="metadata" className="aspect-square w-full object-cover" />
              ) : (
                <img src={f.url} alt={f.file.name} className="aspect-square w-full object-cover" />
              )}
              <button type="button" aria-label={`Remove ${f.file.name}`} onClick={() => att.remove(f.key)} className="absolute right-1 top-1 grid size-7 place-items-center rounded-full bg-ink-black/70 text-pure-white">
                <X className="size-4" />
              </button>
              <p className={`truncate px-2 py-1 text-xs ${f.error ? "text-red-600" : "text-warm-gray"}`} title={f.error || f.file.name}>{f.error || (f.id ? "Ready" : `${f.progress}%`)}</p>
            </li>
          ))}
        </ul>
      )}
      <input ref={input} type="file" multiple hidden accept={Object.keys(MEDIA_TYPES).join(",")} onChange={(e) => { att.add([...(e.target.files ?? [])]); e.target.value = ""; }} />
      <div className="flex flex-wrap items-center gap-3">
        <Button type="button" variant="secondary" icon={<ImagePlus className="size-4" />} onClick={() => input.current?.click()}>Add photos or videos</Button>
        <span className="text-xs text-warm-gray">Or paste or drop them here. Up to 10 files, 48 MB in total.</span>
      </div>
    </>
  );
}

/** Photos and videos of a message that was already created. */
export function MediaStrip({ base, kinds }: { base: string; kinds: string[] }) {
  if (!kinds.length) return null;
  return (
    <ul className="grid grid-cols-3 gap-2">
      {kinds.map((kind, n) => (
        <li key={n} className={`overflow-hidden rounded-lg border border-stone-border bg-stone-canvas ${kinds.length === 1 ? "col-span-3" : ""}`}>
          {kind === "video" ? (
            <video src={`${base}/${n}`} controls playsInline preload="metadata" className={kinds.length === 1 ? "max-h-72 w-full" : "aspect-square w-full object-cover"} />
          ) : (
            <a href={`${base}/${n}`} target="_blank" rel="noopener noreferrer">
              <img src={`${base}/${n}`} alt={`Attached file ${n + 1}`} loading="lazy" className={kinds.length === 1 ? "max-h-72 w-full object-contain" : "aspect-square w-full object-cover"} />
            </a>
          )}
        </li>
      ))}
    </ul>
  );
}
