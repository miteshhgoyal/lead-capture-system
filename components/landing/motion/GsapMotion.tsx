"use client";

import { useEffect, useRef, useSyncExternalStore, type RefObject } from "react";
import type { AnimationStyle } from "@/lib/page-builder/types";
import { usePrefersReducedMotion } from "./hooks";

/**
 * Sections are code-split, so some hydrate after this effect runs. Touching their markup early
 * makes React report a mismatch, so wait until every element belongs to React (3s at most).
 */
function whenHydrated(root: HTMLElement) {
  const owned = (el: Element) => Object.keys(el).some((k) => k.startsWith("__reactFiber"));
  const started = performance.now();
  return new Promise<void>((resolve) => {
    const check = () => {
      const done = Array.from(root.querySelectorAll("header, section, section *, footer, footer *")).every(owned);
      if (done || performance.now() - started > 3000) window.setTimeout(resolve, 60);
      else window.setTimeout(check, 50);
    };
    check();
  });
}

const subscribe = () => () => {};

/**
 * Loads GSAP on the client and runs the director over `rootRef`. The root is rendered with
 * data-gsap="pending" (hero held back by CSS, with a timed fail-safe) and switched to "on" here.
 */
export function GsapMotion({ rootRef, style }: { rootRef: RefObject<HTMLElement | null>; style: AnimationStyle }) {
  const reduced = usePrefersReducedMotion();
  const progress = useRef<HTMLDivElement>(null);
  // Client only: the server markup stays exactly as it was before GSAP.
  const mounted = useSyncExternalStore(subscribe, () => true, () => false);
  const active = mounted && style !== "none" && !reduced;

  useEffect(() => {
    const root = rootRef.current;
    if (!root || style === "none" || reduced) {
      root?.setAttribute("data-gsap", "off");
      return;
    }
    let cancelled = false;
    let cleanup = () => {};
    Promise.all([import("gsap"), import("gsap/ScrollTrigger"), import("gsap/SplitText"), import("./gsap-director"), whenHydrated(root)])
      .then(([{ gsap }, { ScrollTrigger }, { SplitText }, { directPage }]) => {
        if (cancelled) return;
        cleanup = directPage({ gsap, ScrollTrigger, SplitText }, root, style, progress.current);
        root.setAttribute("data-gsap", "on");
      })
      .catch(() => root.setAttribute("data-gsap", "off"));
    return () => {
      cancelled = true;
      cleanup();
    };
  }, [rootRef, style, reduced]);

  if (!active) return null;
  return <div ref={progress} aria-hidden="true" data-gsap-skip className="gsap-progress" />;
}
