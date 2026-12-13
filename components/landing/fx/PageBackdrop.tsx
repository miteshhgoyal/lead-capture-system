"use client";

import type { Backdrop, ComponentVariantMap } from "@/lib/page-builder/types";
import { resolveVariant } from "@/lib/page-builder/variants";
import {
  Aurora,
  Beams,
  BlueprintGrid,
  DotGrid,
  DotMatrix,
  GraphPaper,
  Mesh,
  Noise,
  RuledPaper,
  Topographic,
} from "./backgrounds";

/** Pure-CSS patterns (see `.pbg-*` in globals.css). */
const PATTERNS = ["fine-grid", "cross-grid", "diagonal-lines", "pinstripes", "columns", "rings", "halftone", "spotlight", "horizon", "corner-glow", "waves", "isometric", "checker", "plus-field", "arches"] as const;

interface CursorGridVariant {
  gridStyle: "lines" | "dashed" | "dots" | "crosses";
  highlight: "area" | "cell";
  falloff: "linear" | "smooth" | "sharp";
  ambient: boolean;
}

/**
 * The fixed atmosphere under every section of a page (themeConfig.backdrop). One shared backdrop
 * is what keeps differently-shuffled sections looking like parts of the same page.
 * `blobs` is the original look and the default for pages saved before backdrops existed.
 */
export function PageBackdrop({
  kind,
  fixed = true,
  isPro = false,
  variantConfig,
}: {
  kind?: Backdrop | null;
  fixed?: boolean;
  isPro?: boolean;
  variantConfig?: ComponentVariantMap;
}) {
  const k: Backdrop = kind ?? "blobs";
  const cg = resolveVariant<CursorGridVariant>("backdrop_cursor-grid", variantConfig);
  const blobs = (
    <>
      <div className="f-blob a" />
      <div className="f-blob b" />
      <div className="f-blob c" />
    </>
  );
  return (
    <div aria-hidden="true" className={`pointer-events-none ${fixed ? "fixed" : "absolute"} inset-0 overflow-hidden`}>
      {k === "blobs" && blobs}
      {k === "noise" && (
        <>
          {blobs}
          <Noise />
        </>
      )}
      {k === "aurora" && <Aurora fade="none" soft />}
      {k === "grid" && (
        <>
          <div className="f-blob a" />
          <div className="rt-bd-grid" />
        </>
      )}
      {k === "dots" && (
        <>
          <div className="f-blob b" />
          <DotGrid fade="none" interactive={false} />
        </>
      )}
      {k === "beams" && (isPro || variantConfig ? <Beams fade="none" /> : blobs)}
      {k === "mesh" && <Mesh fade="none" />}
      {k === "graph-paper" && (
        <GraphPaper
          fade="none"
          gridStyle={cg.gridStyle}
          highlight={cg.highlight}
          falloff={cg.falloff}
          ambient={cg.ambient}
        />
      )}
      {k === "ruled-paper" && <RuledPaper fade="none" />}
      {k === "blueprint" && <BlueprintGrid fade="none" />}
      {k === "topographic" && <Topographic fade="none" />}
      {k === "dot-matrix" && <DotMatrix fade="none" />}
      {(PATTERNS as readonly string[]).includes(k) && <div className={`pbg pbg-${k}`} />}
    </div>
  );
}
