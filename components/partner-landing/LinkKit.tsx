"use client";

import { Check, Copy } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { copyTexts, PLACES } from "./content";
import { useName } from "./Name";
import { track } from "./track";

async function copy(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Older browsers and pages without clipboard permission.
    const t = Object.assign(document.createElement("textarea"), { value: text });
    t.style.cssText = "position:fixed;opacity:0";
    document.body.append(t);
    t.select();
    const ok = document.execCommand("copy");
    t.remove();
    return ok;
  }
}

function CopyButton({ text, label }: { text: string; label: string }) {
  const [state, setState] = useState<"" | "done" | "failed">("");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  return (
    <button type="button" aria-label={`Copy: ${label}`} onClick={async () => {
      const ok = await copy(text);
      setState(ok ? "done" : "failed");
      if (ok) track("partner_copy_text", { text: label });
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setState(""), 2000);
    }} className={`inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full border px-4 text-sm font-semibold transition-[transform,background-color,border-color] duration-200 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-signal ${state === "done" ? "border-gold bg-gold text-ink-black" : "border-stone-muted bg-pure-white text-ink-black hover:border-blue-signal"}`}>
      {state === "done" ? <Check aria-hidden="true" className="size-4" /> : <Copy aria-hidden="true" className="size-4" />}
      <span aria-live="polite">{state === "done" ? "Copied" : state === "failed" ? "Select and copy" : "Copy"}</span>
    </button>
  );
}

export function LinkKit() {
  const { link } = useName();
  return (
    <div className="grid gap-12 lg:grid-cols-[.8fr_1.2fr] lg:gap-16">
      <dl className="divide-y divide-stone-border border-y border-stone-border self-start" data-stagger>
        {PLACES.map((p) => <div key={p.id} className="grid gap-1 py-4 sm:grid-cols-[150px_1fr] sm:gap-4"><dt className="font-semibold text-ink-black">{p.label}</dt><dd className="text-warm-gray">{p.tip}</dd></div>)}
      </dl>
      <div>
        <h3 className="font-display text-2xl font-medium tracking-tight text-ink-black">Words you can paste today</h3>
        <ul className="mt-5 space-y-3" data-stagger>
          {copyTexts(link).map((t) => (
            <li key={t.id} className="flex flex-col gap-3 rounded-2xl bg-stone-canvas p-5 sm:flex-row sm:items-start sm:justify-between sm:gap-6">
              <div className="min-w-0"><p className="text-sm font-semibold text-blue-edge">{t.label}</p><p className="mt-1 break-words leading-relaxed text-ink-black">{t.text}</p></div>
              <CopyButton text={t.text} label={t.label} />
            </li>
          ))}
        </ul>
        <p className="mt-5 border-l-4 border-gold pl-4 font-medium text-ink-black">Say it is a partner link, and never promise profits.</p>
      </div>
    </div>
  );
}
