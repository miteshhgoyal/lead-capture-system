"use client";

import { useEffect, useRef, useState } from "react";

const RAMP_A = " .:-=+*#%@";
const RAMP_B = " ·:;+=xX$&";

/**
 * Raw 2D canvas ASCII emblem renderer (zero external deps like ogl/three).
 * Parks immediately when off-screen or hidden, follows CSS `--accent-text`/`--ink` surface polarity.
 */
export default function AsciiMonogramCanvas({
  label,
  charset = "rampA",
  mode = "card",
  waves = true,
  scramble = false,
}: {
  label: string;
  charset?: "rampA" | "rampB";
  mode?: "card" | "hero";
  waves?: boolean;
  scramble?: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) {
      setFailed(true);
      return;
    }

    const ramp = charset === "rampB" ? RAMP_B : RAMP_A;
    const scratch = document.createElement("canvas");
    scratch.width = mode === "hero" ? 300 : 220;
    scratch.height = mode === "hero" ? 110 : 90;
    const sctx = scratch.getContext("2d");
    if (!sctx) {
      setFailed(true);
      return;
    }

    let raf = 0;
    let visible = true;
    let t = 0;
    let mx = 0.5;
    let my = 0.5;

    const cleanLabel = label.trim().toUpperCase().slice(0, 10) || "STUDIO";
    const renderSource = () => {
      sctx.clearRect(0, 0, scratch.width, scratch.height);
      sctx.fillStyle = "#ffffff";
      let size = mode === "hero" ? 64 : 52;
      sctx.font = `800 ${size}px ui-monospace, monospace`;
      while (size > 22 && sctx.measureText(cleanLabel).width > scratch.width * 0.88) {
        size -= 4;
        sctx.font = `800 ${size}px ui-monospace, monospace`;
      }
      sctx.textAlign = "center";
      sctx.textBaseline = "middle";
      sctx.fillText(cleanLabel, scratch.width / 2, scratch.height / 2);
      return sctx.getImageData(0, 0, scratch.width, scratch.height).data;
    };

    const pixels = renderSource();

    const draw = () => {
      raf = 0;
      if (!visible || document.hidden) return;
      const w = canvas.clientWidth || (mode === "hero" ? 560 : 260);
      const h = canvas.clientHeight || (mode === "hero" ? 260 : 160);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      const style = getComputedStyle(canvas);
      const accent =
        style.getPropertyValue("--accent-text").trim() ||
        style.getPropertyValue("--accent").trim() ||
        "#3b36e0";
      ctx.fillStyle = accent;
      ctx.font = mode === "hero" ? "700 10px ui-monospace, monospace" : "600 9px ui-monospace, monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      const cols = mode === "hero" ? 52 : 36;
      const rows = mode === "hero" ? 22 : 16;
      const cw = w / cols;
      const ch = h / rows;

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const waveShift = waves ? Math.sin(t * 2 + c * 0.25) * 0.025 : 0;
          const sx = Math.min(scratch.width - 1, Math.max(0, Math.floor(((c / cols) + waveShift) * scratch.width)));
          const sy = Math.min(scratch.height - 1, Math.max(0, Math.floor((r / rows) * scratch.height)));
          const alpha = pixels[(sy * scratch.width + sx) * 4 + 3] / 255;
          if (alpha < 0.08) continue;
          const dist = Math.hypot(c / cols - mx, r / rows - my);
          const shimmer = dist < 0.25 ? Math.sin(t * 4 + c + r) * 0.25 : 0;
          const jitter = scramble && dist < 0.2 ? Math.floor(Math.abs(Math.sin(t * 11 + c * r)) * 3) : 0;
          const idx = Math.min(
            ramp.length - 1,
            Math.max(1, Math.round((alpha + shimmer) * (ramp.length - 1)) + jitter) % ramp.length
          );
          ctx.globalAlpha = Math.min(1, 0.42 + alpha * 0.58);
          ctx.fillText(ramp[idx], (c + 0.5) * cw, (r + 0.5) * ch);
        }
      }
      ctx.globalAlpha = 1;
      t += 0.03;
      raf = requestAnimationFrame(draw);
    };

    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible && !raf) raf = requestAnimationFrame(draw);
    });
    io.observe(canvas);

    const onMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      mx = (e.clientX - rect.left) / rect.width;
      my = (e.clientY - rect.top) / rect.height;
    };
    canvas.addEventListener("pointermove", onMove, { passive: true });
    raf = requestAnimationFrame(draw);

    return () => {
      if (raf) cancelAnimationFrame(raf);
      io.disconnect();
      canvas.removeEventListener("pointermove", onMove);
    };
  }, [label, charset, mode, waves, scramble]);

  if (failed) return null;
  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={mode === "hero" ? "h-56 w-full sm:h-64" : "h-40 w-full rounded-2xl"}
    />
  );
}
