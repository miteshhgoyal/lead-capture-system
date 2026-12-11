"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { usePrefersReducedMotion } from "../motion/hooks";

/**
 * Background effects for hero sections and bands (React Bits-style Aurora, Beams, Squares, DotGrid,
 * Retro Grid, Particles, Orb ...). Everything here is dependency-free, decorative (aria-hidden,
 * pointer-events none), deterministic on the server and driven only by the page's own colour tokens.
 * Pass `fade` so the effect melts into the neighbouring section instead of ending on a hard edge.
 */
export type FxFade = "b" | "t" | "y" | "none";

type CssVar = CSSProperties & Record<`--${string}`, string | number | undefined>;

interface FxProps {
  className?: string;
  fade?: FxFade;
}

/** Shared absolutely-positioned, click-through wrapper. */
export function FxLayer({ fade = "none", className = "", fixed = false, children }: FxProps & { fixed?: boolean; children?: ReactNode }) {
  return (
    <div aria-hidden="true" data-fade={fade === "none" ? undefined : fade} className={`rt-fx ${fixed ? "rt-fx-fixed" : ""} ${className}`.trim()}>
      {children}
    </div>
  );
}

/** Three slow blurred colour fields in the brand colours. */
export function Aurora({ className = "", fade = "b", soft = false }: FxProps & { soft?: boolean }) {
  return (
    <FxLayer fade={fade} className={className}>
      <div className="rt-aurora" data-soft={String(soft)}>
        <i />
        <i />
        <i />
      </div>
    </FxLayer>
  );
}

/**
 * Dot matrix. With `interactive` the dots near the pointer light up in the accent colour
 * (the pointer is tracked on the parent section, so it works even though the layer is click-through).
 */
export function DotGrid({ className = "", fade = "b", interactive = true }: FxProps & { interactive?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = usePrefersReducedMotion();
  useEffect(() => {
    const el = ref.current;
    const host = el?.parentElement;
    if (!el || !host || !interactive || reduced) return;
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const r = host.getBoundingClientRect();
      el.style.setProperty("--mx", `${e.clientX - r.left}px`);
      el.style.setProperty("--my", `${e.clientY - r.top}px`);
    };
    host.addEventListener("pointermove", move);
    return () => host.removeEventListener("pointermove", move);
  }, [interactive, reduced]);
  return (
    <FxLayer fade={fade} className={className}>
      <div ref={ref} className="absolute inset-0">
        <div className="rt-dots" />
        {interactive ? <div className="rt-dots-hot" /> : null}
      </div>
    </FxLayer>
  );
}

const CELLS: [number, number, number][] = [
  [2, 1, 0], [5, 3, -2], [8, 0, -4], [11, 2, -1], [14, 4, -3], [17, 1, -5], [20, 3, -2.5], [3, 5, -4.5], [9, 6, -1.5], [15, 6, -3.5], [23, 2, -0.5], [26, 5, -5.5],
];

/** A square grid in which a few cells slowly light up. */
export function Squares({ className = "", fade = "b" }: FxProps) {
  return (
    <FxLayer fade={fade} className={className}>
      <div className="rt-squares">
        {CELLS.map(([c, r, dl], i) => (
          <i key={i} style={{ "--c": c, "--r": r, "--dl": `${dl}s` } as CssVar} />
        ))}
      </div>
    </FxLayer>
  );
}

/** Perspective grid floor running to a glowing horizon. Best at the bottom of a section. */
export function RetroGrid({ className = "", fade = "t" }: FxProps) {
  return (
    <FxLayer fade={fade} className={className}>
      <div className="rt-retro">
        <div className="rt-retro-plane" />
      </div>
    </FxLayer>
  );
}

/** A glowing sphere. Size and position come from `className` (e.g. "left-1/2 top-10 size-72 -translate-x-1/2"). */
export function Orb({ className = "" }: { className?: string }) {
  return <span aria-hidden="true" className={`rt-orb ${className}`.trim()} />;
}

/** Concentric rings expanding from the centre. */
export function Rings({ className = "", fade = "y", size = 900 }: FxProps & { size?: number }) {
  return (
    <FxLayer fade={fade} className={`rt-rings ${className}`.trim()}>
      {[0, 1, 2, 3, 4].map((k) => (
        <i key={k} style={{ "--k": k, "--s": `${size}px` } as CssVar} />
      ))}
    </FxLayer>
  );
}

/** Film grain overlay. */
export function Noise({ className = "" }: { className?: string }) {
  return <div aria-hidden="true" className={`rt-noise ${className}`.trim()} />;
}

/** Static multi-colour mesh gradient (no animation). */
export function Mesh({ className = "", fade = "b" }: FxProps) {
  return (
    <FxLayer fade={fade} className={className}>
      <div className="rt-mesh" />
    </FxLayer>
  );
}

/** Graph paper / CursorGrid with configurable gridStyle, highlight, falloff, and ambient wave. */
export function GraphPaper({
  className = "",
  fade = "b",
  interactive = true,
  gridStyle = "lines",
  highlight = "area",
  falloff = "smooth",
  ambient = false,
}: FxProps & {
  interactive?: boolean;
  gridStyle?: "lines" | "dashed" | "dots" | "crosses";
  highlight?: "area" | "cell";
  falloff?: "linear" | "smooth" | "sharp";
  ambient?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = usePrefersReducedMotion();
  useEffect(() => {
    const el = ref.current;
    const host = el?.parentElement;
    if (!el || !host || !interactive || reduced) return;
    if (!window.matchMedia?.("(pointer: fine)")?.matches) return;
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const r = host.getBoundingClientRect();
      const rawX = e.clientX - r.left;
      const rawY = e.clientY - r.top;
      const x = highlight === "cell" ? Math.floor(rawX / 24) * 24 + 12 : rawX;
      const y = highlight === "cell" ? Math.floor(rawY / 24) * 24 + 12 : rawY;
      el.style.setProperty("--mx", `${x}px`);
      el.style.setProperty("--my", `${y}px`);
    };
    host.addEventListener("pointermove", move, { passive: true });
    return () => host.removeEventListener("pointermove", move);
  }, [interactive, reduced, highlight]);
  const radius = falloff === "sharp" ? "140px" : falloff === "linear" ? "260px" : "220px";
  return (
    <FxLayer fade={fade} className={className}>
      <div ref={ref} className="absolute inset-0">
        <div
          className={`pro-bd-graph ${ambient && !reduced ? "animate-pulse" : ""}`}
          data-grid-style={gridStyle}
        />
        {interactive && !reduced ? (
          <div
            className="pro-bd-graph-hot hidden md:block"
            style={{
              WebkitMaskImage: `radial-gradient(${radius} circle at var(--mx, 50%) var(--my, 28%), #000, transparent 72%)`,
              maskImage: `radial-gradient(${radius} circle at var(--mx, 50%) var(--my, 28%), #000, transparent 72%)`,
            }}
          />
        ) : null}
      </div>
    </FxLayer>
  );
}

/** Directional architectural light beams rendered in CSS without heavy shader bundles. */
export function Beams({ className = "", fade = "b" }: FxProps) {
  return (
    <FxLayer fade={fade} className={className}>
      <div className="pro-bd-beams" />
    </FxLayer>
  );
}

/** Warm editorial ruled notebook paper with subtle margin rule. */
export function RuledPaper({ className = "", fade = "b" }: FxProps) {
  return (
    <FxLayer fade={fade} className={className}>
      <div className="pro-bd-ruled" />
    </FxLayer>
  );
}

/** Technical blueprint crosshairs and subgrid. */
export function BlueprintGrid({ className = "", fade = "b" }: FxProps) {
  return (
    <FxLayer fade={fade} className={className}>
      <div className="pro-bd-blueprint" />
    </FxLayer>
  );
}

/** Layered SVG topographic contour curves. */
export function Topographic({ className = "", fade = "b" }: FxProps) {
  return (
    <FxLayer fade={fade} className={className}>
      <svg className="pro-bd-topo size-full" viewBox="0 0 1200 720" preserveAspectRatio="xMidYMid slice">
        <g fill="none" stroke="currentColor" strokeWidth="1.2">
          <path d="M-80 180 C 160 80, 420 260, 680 140 S 1060 60, 1280 210" />
          <path d="M-80 240 C 180 140, 430 320, 690 195 S 1040 120, 1280 270" />
          <path d="M-80 310 C 200 205, 440 385, 700 260 S 1030 190, 1280 340" />
          <path d="M-80 385 C 210 275, 455 450, 710 330 S 1015 265, 1280 415" />
          <path d="M-80 465 C 220 355, 470 520, 725 405 S 1005 345, 1280 495" />
          <path d="M-80 545 C 240 440, 485 590, 740 485 S 995 430, 1280 575" />
          <ellipse cx="320" cy="240" rx="180" ry="78" />
          <ellipse cx="320" cy="240" rx="110" ry="44" />
          <ellipse cx="890" cy="430" rx="210" ry="92" />
          <ellipse cx="890" cy="430" rx="125" ry="52" />
        </g>
      </svg>
    </FxLayer>
  );
}

/** Crisp dot matrix with desktop-only pointer accent reveal. */
export function DotMatrix({ className = "", fade = "b", interactive = true }: FxProps & { interactive?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = usePrefersReducedMotion();
  useEffect(() => {
    const el = ref.current;
    const host = el?.parentElement;
    if (!el || !host || !interactive || reduced) return;
    if (!window.matchMedia?.("(pointer: fine)")?.matches) return;
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const r = host.getBoundingClientRect();
      el.style.setProperty("--mx", `${e.clientX - r.left}px`);
      el.style.setProperty("--my", `${e.clientY - r.top}px`);
    };
    host.addEventListener("pointermove", move, { passive: true });
    return () => host.removeEventListener("pointermove", move);
  }, [interactive, reduced]);
  return (
    <FxLayer fade={fade} className={className}>
      <div ref={ref} className="absolute inset-0">
        <div className="pro-bd-dotmatrix" />
        {interactive && !reduced ? <div className="pro-bd-dotmatrix-hot hidden md:block" /> : null}
      </div>
    </FxLayer>
  );
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  hue: 0 | 1;
}

/**
 * Drifting points joined by faint lines when they come close (a "network" look).
 * Canvas, capped at 2x DPR, paused while off-screen or in a hidden tab, drawn once for reduced motion.
 */
export function Particles({ count = 46, link = 120, className = "", fade = "b" }: FxProps & { count?: number; link?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const reduced = usePrefersReducedMotion();

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const host = canvas.parentElement ?? canvas;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const n = window.innerWidth < 640 ? Math.round(count * 0.55) : count;
    const ps: Particle[] = Array.from({ length: n }, () => ({
      x: Math.random(),
      y: Math.random(),
      vx: (Math.random() - 0.5) * 0.018,
      vy: (Math.random() - 0.5) * 0.018,
      r: 1 + Math.random() * 1.6,
      hue: Math.random() < 0.7 ? 0 : 1,
    }));
    let w = 0;
    let h = 0;
    let raf = 0;
    let last = 0;
    let frame = 0;
    let visible = true;
    let c1 = "#6366f1";
    let c2 = "#8b5cf6";

    const readColours = () => {
      const s = getComputedStyle(canvas);
      c1 = s.getPropertyValue("--accent").trim() || c1;
      c2 = s.getPropertyValue("--accent-2").trim() || c1;
    };
    const resize = () => {
      const r = host.getBoundingClientRect();
      w = Math.max(1, Math.round(r.width));
      h = Math.max(1, Math.round(r.height));
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      for (let i = 0; i < ps.length; i++) {
        const a = ps[i];
        for (let j = i + 1; j < ps.length; j++) {
          const b = ps[j];
          const dx = (a.x - b.x) * w;
          const dy = (a.y - b.y) * h;
          const d = Math.hypot(dx, dy);
          if (d < link) {
            ctx.globalAlpha = (1 - d / link) * 0.28;
            ctx.strokeStyle = c1;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(a.x * w, a.y * h);
            ctx.lineTo(b.x * w, b.y * h);
            ctx.stroke();
          }
        }
      }
      for (const p of ps) {
        ctx.globalAlpha = 0.65;
        ctx.fillStyle = p.hue ? c2 : c1;
        ctx.beginPath();
        ctx.arc(p.x * w, p.y * h, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    };
    const step = (t: number) => {
      raf = 0;
      if (!visible || document.hidden) return;
      const dt = Math.min((t - last) / 1000, 0.05) || 0;
      last = t;
      if (frame++ % 120 === 0) readColours();
      for (const p of ps) {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.x < -0.02) p.x = 1.02;
        else if (p.x > 1.02) p.x = -0.02;
        if (p.y < -0.02) p.y = 1.02;
        else if (p.y > 1.02) p.y = -0.02;
      }
      draw();
      raf = requestAnimationFrame(step);
    };
    const start = () => {
      if (!raf && !reduced) {
        last = performance.now();
        raf = requestAnimationFrame(step);
      }
    };

    readColours();
    resize();
    draw();
    const ro = new ResizeObserver(() => {
      resize();
      draw();
    });
    ro.observe(host);
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) start();
    });
    io.observe(host);
    const onVis = () => {
      if (!document.hidden) start();
    };
    document.addEventListener("visibilitychange", onVis);
    start();
    return () => {
      if (raf) cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [count, link, reduced]);

  return (
    <FxLayer fade={fade} className={className}>
      <canvas ref={ref} className="absolute inset-0 size-full" />
    </FxLayer>
  );
}
