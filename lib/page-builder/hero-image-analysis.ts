import type { HeroImageKind } from "./image-heroes";

export interface HeroImageAnalysis {
  kind: HeroImageKind;
  /** Box without the empty transparent border (whole image when there is none). */
  bounds: { x: number; y: number; width: number; height: number };
  /** Horizontal centre of the detail in the picture, 0-1. */
  focusX: number;
}

/** A photo with rounded corners or a soft edge stays below this share of empty pixels. */
const CUTOUT_EMPTY_SHARE = 0.05;
/** Faint enough to keep wisps of hair, strong enough to ignore export noise. */
const VISIBLE_ALPHA = 12;
/** The bottom edge must be solid, or a faded shadow would leave a gap above the hero edge. */
const SOLID_ALPHA = 64;
/** Brightness steps below this are smooth background (sky, wall, gradient), not the subject. */
const EDGE_STEP = 14;

/** Reads RGBA pixels: is there a transparent background, where does the picture start, where is the subject. */
export function analyzeHeroPixels(data: Uint8ClampedArray, width: number, height: number): HeroImageAnalysis {
  const rows = new Uint32Array(height);
  const solidRows = new Uint32Array(height);
  const cols = new Uint32Array(width);
  let detail = 0;
  let detailX = 0;
  let empty = 0;

  for (let y = 0; y < height; y++) {
    let prev = -1;
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      const alpha = data[i + 3];
      if (alpha <= VISIBLE_ALPHA) {
        empty++;
        prev = -1;
        continue;
      }
      rows[y]++;
      cols[x]++;
      if (alpha > SOLID_ALPHA) solidRows[y]++;
      const light = data[i] * 0.3 + data[i + 1] * 0.59 + data[i + 2] * 0.11;
      const step = Math.abs(light - prev);
      if (prev >= 0 && step > EDGE_STEP) {
        detail += step;
        detailX += step * x;
      }
      prev = light;
    }
  }

  const bounds = { x: 0, y: 0, width, height };
  if (empty > 0 && empty < width * height) {
    // A single stray pixel must not stop the trim.
    const used = (n: number) => n >= 2;
    const first = (a: Uint32Array) => a.findIndex(used);
    const last = (a: Uint32Array) => a.length - 1 - [...a].reverse().findIndex(used);
    if (rows.some(used) && cols.some(used)) {
      const bottom = last(solidRows.some(used) ? solidRows : rows);
      bounds.x = first(cols);
      bounds.y = Math.min(first(rows), bottom);
      bounds.width = last(cols) - bounds.x + 1;
      bounds.height = bottom - bounds.y + 1;
    }
  }

  const focusX = detail ? Math.round((detailX / detail / width) * 100) / 100 : 0.5;
  return { kind: empty / (width * height) >= CUTOUT_EMPTY_SHARE ? "cutout" : "photo", bounds, focusX };
}
