"use client";

import { useEffect, useRef, useState } from "react";

const CHARSET = " .:-=+*#%@";

/**
 * Raw WebGL2 / 2D canvas ASCII emblem renderer (zero external deps like ogl/three).
 * Parks immediately when off-screen or hidden.
 */
export default function AsciiMonogramCanvas({ label }: { label: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) {
      setFailed(true);
      return;
    }

    const scratch = document.createElement("canvas");
    scratch.width = 160;
    scratch.height = 90;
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

    const renderSource = () => {
      sctx.clearRect(0, 0, scratch.width, scratch.height);
      sctx.fillStyle = "#ffffff";
      sctx.font = "800 54px ui-monospace, monospace";
      sctx.textAlign = "center";
      sctx.textBaseline = "middle";
      sctx.fillText(label.slice(0, 4).toUpperCase(), scratch.width / 2, scratch.height / 2);
      return sctx.getImageData(0, 0, scratch.width, scratch.height).data;
    };

    const pixels = renderSource();

    const draw = () => {
      raf = 0;
      if (!visible || document.hidden) return;
      const w = canvas.clientWidth || 260;
      const h = canvas.clientHeight || 160;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      const style = getComputedStyle(canvas);
      const accent = style.getPropertyValue("--accent-text").trim() || style.getPropertyValue("--accent").trim() || "#3b36e0";
      ctx.fillStyle = accent;
      ctx.font = "600 9px ui-monospace, monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      const cols = 32;
      const rows = 16;
      const cw = w / cols;
      const ch = h / rows;

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const sx = Math.floor((c / cols) * scratch.width);
          const sy = Math.floor((r / rows) * scratch.height);
          const alpha = pixels[(sy * scratch.width + sx) * 4 + 3] / 255;
          if (alpha < 0.08) continue;
          const dist = Math.hypot(c / cols - mx, r / rows - my);
          const shimmer = dist < 0.25 ? Math.sin(t * 4 + c + r) * 0.25 : 0;
          const idx = Math.min(CHARSET.length - 1, Math.max(1, Math.round((alpha + shimmer) * (CHARSET.length - 1))));
          ctx.globalAlpha = Math.min(1, 0.4 + alpha * 0.6);
          ctx.fillText(CHARSET[idx], (c + 0.5) * cw, (r + 0.5) * ch);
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
  }, [label]);

  if (failed) return null;
  return <canvas ref={canvasRef} aria-hidden="true" className="h-40 w-full rounded-2xl" />;
}
