"use client";

/**
 * Shared engine for the interactive Pro layouts: canvas effects painted in the partner's own theme colours,
 * and scroll progress written to a CSS variable. Everything here is decoration: without JavaScript, or with
 * reduced motion, the layouts render complete and readable.
 */

import { useEffect, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from "react";
import dynamic from "next/dynamic";
import PixelCard from "@/components/ui/reactbits/PixelCard";
import { usePrefersReducedMotion } from "../../motion/hooks";

const DotGrid = dynamic(() => import("@/components/ui/reactbits/DotGrid"), { ssr: false });
const Waves = dynamic(() => import("@/components/ui/reactbits/Waves"), { ssr: false });
const ShapeGrid = dynamic(() => import("@/components/ui/reactbits/ShapeGrid"), { ssr: false });
const MagnetLines = dynamic(() => import("@/components/ui/reactbits/MagnetLines"), { ssr: false });

export interface LiveColors {
  accent: string;
  /** Ink mixed into the background: visible as texture, never competing with text. */
  faint: string;
  soft: string;
  dark: boolean;
}

type Rgb = [number, number, number];
const hex = (c: Rgb) => `#${c.map((v) => Math.round(v).toString(16).padStart(2, "0")).join("")}`;
const mix = (a: Rgb, b: Rgb, t: number): Rgb => [0, 1, 2].map((i) => a[i] + (b[i] - a[i]) * t) as Rgb;

/** Resolves theme variables to plain hex, whatever syntax they use (canvas effects only read hex). */
function readColors(el: HTMLElement): LiveColors | null {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1;
  const pen = canvas.getContext("2d", { willReadFrequently: true });
  if (!pen) return null;
  const resolve = (name: string): Rgb => {
    el.style.color = `var(${name})`;
    pen.clearRect(0, 0, 1, 1);
    pen.fillStyle = getComputedStyle(el).color;
    pen.fillRect(0, 0, 1, 1);
    const [r, g, b] = pen.getImageData(0, 0, 1, 1).data;
    return [r, g, b];
  };
  const accent = resolve("--accent");
  const ink = resolve("--ink");
  const bg = resolve("--bg");
  el.style.color = "";
  return {
    accent: hex(accent),
    faint: hex(mix(bg, ink, 0.2)),
    soft: hex(mix(bg, accent, 0.45)),
    dark: bg[0] * 0.299 + bg[1] * 0.587 + bg[2] * 0.114 < 128,
  };
}

/** The theme colours at `ref`, kept in step with the light/dark switch. Null until mounted. */
export function useLiveColors(ref: RefObject<HTMLElement | null>): LiveColors | null {
  const [colors, setColors] = useState<LiveColors | null>(null);
  useEffect(() => {
    const read = () => {
      const next = ref.current ? readColors(ref.current) : null;
      if (next) setColors((prev) => (prev && JSON.stringify(prev) === JSON.stringify(next) ? prev : next));
    };
    const frame = requestAnimationFrame(read);
    const observer = new MutationObserver(read);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [ref]);
  return colors;
}

export type FieldKind = "dots" | "waves" | "cells" | "needles";

/** A decorative canvas layer that fills its positioned parent and answers the pointer. */
export function LiveField({ kind, className = "", style }: { kind: FieldKind; className?: string; style?: CSSProperties }) {
  const probe = useRef<HTMLSpanElement>(null);
  const colors = useLiveColors(probe);
  return (
    <div aria-hidden="true" data-gsap-skip className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`.trim()} style={style}>
      <span ref={probe} className="hidden" />
      {colors && kind === "dots" ? (
        <DotGrid dotSize={4} gap={22} baseColor={colors.faint} activeColor={colors.accent} proximity={150} shockRadius={260} shockStrength={4} glow={0.25} />
      ) : null}
      {colors && kind === "waves" ? (
        <Waves lineColor={colors.faint} accentColor={colors.accent} spacing={14} amplitude={26} speed={0.6} lineWidth={1} />
      ) : null}
      {colors && kind === "cells" ? (
        <ShapeGrid cellSize={46} speed={0.18} lineColor={colors.faint} hoverColor={colors.accent} hoverFillColor={colors.accent} fillOpacity={0.2} glow={0.15} fade={0} radius={2} />
      ) : null}
      {colors && kind === "needles" ? (
        <MagnetLines spacing={38} lineColor={colors.soft} accentColor={colors.accent} lineWidth={3} lineHeight={20} fade={0.35} idle />
      ) : null}
    </div>
  );
}

/** A themed card whose surface blooms with pixels in the partner's colour under the pointer. */
export function PixelSurface({ children, className = "" }: { children: ReactNode; className?: string }) {
  const probe = useRef<HTMLSpanElement>(null);
  const colors = useLiveColors(probe);
  return (
    <PixelCard
      noFocus
      theme={colors?.dark ? "dark" : "light"}
      colors={colors ? [colors.accent, colors.soft, colors.faint] : undefined}
      glowColor={colors?.accent}
      origin="pointer"
      gap={9}
      opacity={0.55}
      spotlight={0.2}
      glow={0.2}
      className={`h-auto! w-auto! place-items-stretch! select-text! border border-hairline bg-card! bg-none! shadow-none! rounded-[var(--radius-2xl,1rem)]! ${className}`.trim()}
    >
      <div>
        <span ref={probe} className="hidden" />
        {children}
      </div>
    </PixelCard>
  );
}

interface ScrollRange {
  /** Progress is 0 when the element's top crosses this share of the viewport height. */
  from: number;
  /** Progress is 1 when its bottom crosses this share... */
  to?: number;
  /** ...or after this many viewport heights of scrolling. */
  over?: number;
  onChange?: (progress: number) => void;
}

/**
 * Writes an element's scroll progress (0 to 1) to `--p` on the element itself, so CSS can use it without
 * re-rendering React. With reduced motion `--p` stays unset: styles fall back to their finished state.
 */
export function useScrollVar<T extends HTMLElement>({ from, to = 0.5, over, onChange }: ScrollRange) {
  const ref = useRef<T>(null);
  const reduced = usePrefersReducedMotion();
  const notify = useRef(onChange);
  useEffect(() => {
    notify.current = onChange;
  });
  useEffect(() => {
    const el = ref.current;
    if (!el || reduced) return;
    let frame = 0;
    let last = -1;
    const update = () => {
      frame = 0;
      const vh = window.innerHeight;
      const rect = el.getBoundingClientRect();
      const distance = over ? over * vh : rect.height + (from - to) * vh;
      const p = Math.min(1, Math.max(0, (from * vh - rect.top) / Math.max(1, distance)));
      if (Math.abs(p - last) < 0.001) return;
      last = p;
      el.style.setProperty("--p", p.toFixed(3));
      notify.current?.(p);
    };
    const queue = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    queue();
    // Capture also hears scrolling containers, such as the layout picker's preview.
    window.addEventListener("scroll", queue, { passive: true, capture: true });
    window.addEventListener("resize", queue);
    return () => {
      window.removeEventListener("scroll", queue, { capture: true });
      window.removeEventListener("resize", queue);
      cancelAnimationFrame(frame);
      el.style.removeProperty("--p");
    };
  }, [from, to, over, reduced]);
  return ref;
}

/** Index of the item nearest the middle of the screen. Items carry `data-step`. */
export function useCentredItem<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [active, setActive] = useState(0);
  useEffect(() => {
    const root = ref.current;
    if (!root || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      (entries) => {
        const hit = entries.find((e) => e.isIntersecting);
        if (hit) setActive(Number((hit.target as HTMLElement).dataset.step) || 0);
      },
      { rootMargin: "-45% 0px -45% 0px" }
    );
    root.querySelectorAll("[data-step]").forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);
  return [ref, active] as const;
}
