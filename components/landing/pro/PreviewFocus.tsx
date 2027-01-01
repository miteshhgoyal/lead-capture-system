"use client";

import { useEffect } from "react";

/**
 * Brings the changed section into view inside the preview. `target` is its position in <main>, or the footer.
 * The preview shows the real lead form, so this also stops it from ever sending a lead.
 */
export function PreviewFocus({ target, note }: { target: number | "footer"; note: string | null }) {
  useEffect(() => {
    const block = (e: Event) => {
      e.preventDefault();
      e.stopImmediatePropagation();
    };
    window.addEventListener("submit", block, true);
    return () => window.removeEventListener("submit", block, true);
  }, []);

  useEffect(() => {
    if (note) return;
    const go = () => {
      const el = target === "footer" ? document.querySelector("footer") : document.querySelector("main")?.children[target];
      if (target !== 0) el?.scrollIntoView({ block: "start", behavior: "auto" });
    };
    // Again once fonts and effects have settled the page's height, unless the viewer has started scrolling.
    go();
    const timer = window.setTimeout(go, 700);
    const stop = () => window.clearTimeout(timer);
    window.addEventListener("wheel", stop, { once: true, passive: true });
    window.addEventListener("touchstart", stop, { once: true, passive: true });
    return () => {
      stop();
      window.removeEventListener("wheel", stop);
      window.removeEventListener("touchstart", stop);
    };
  }, [target, note]);

  return note ? <p role="status" className="relative z-50 bg-ink px-4 py-3 text-center text-sm font-medium text-bg">{note}</p> : null;
}
