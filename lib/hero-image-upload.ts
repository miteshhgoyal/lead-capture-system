"use client";

import { analyzeHeroPixels } from "./page-builder/hero-image-analysis";
import type { HeroImage } from "./page-builder/image-heroes";

export const HERO_IMAGE_ACCEPT = "image/png,image/jpeg,image/webp,image/avif";

const MAX_SOURCE_BYTES = 25 * 1024 * 1024;
/** Working size: large enough that a person in a big empty canvas is still sharp once trimmed. */
const WORK_EDGE = 3000;
const OUTPUT_EDGE = 2000;
/** The upload route accepts 2 MB. */
const MAX_UPLOAD_BYTES = 1.9 * 1024 * 1024;

async function decode(file: File): Promise<HTMLImageElement> {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    return img;
  } catch {
    throw new Error(`"${file.name}" could not be read as an image.`);
  } finally {
    URL.revokeObjectURL(url);
  }
}

function toCanvas(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width));
  canvas.height = Math.max(1, Math.round(height));
  const g = canvas.getContext("2d", { willReadFrequently: true });
  if (!g) throw new Error("This browser cannot process images.");
  g.imageSmoothingQuality = "high";
  return { canvas, g };
}

const encode = (canvas: HTMLCanvasElement, type: string) =>
  new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, 0.9));

/** Detects transparency, trims empty space, shrinks to web size (never enlarges) and uploads through the admin route. */
export async function uploadHeroImage(file: File): Promise<Omit<HeroImage, "id">> {
  if (file.size > MAX_SOURCE_BYTES) throw new Error(`"${file.name}" is over 25 MB.`);
  const img = await decode(file);
  const shrink = Math.min(1, WORK_EDGE / Math.max(img.naturalWidth, img.naturalHeight));
  const work = toCanvas(img.naturalWidth * shrink, img.naturalHeight * shrink);
  work.g.drawImage(img, 0, 0, work.canvas.width, work.canvas.height);
  const pixels = work.g.getImageData(0, 0, work.canvas.width, work.canvas.height);
  const { kind, bounds, focusX } = analyzeHeroPixels(pixels.data, pixels.width, pixels.height);

  let scale = Math.min(1, OUTPUT_EDGE / Math.max(bounds.width, bounds.height));
  for (let attempt = 0; attempt < 8; attempt++, scale *= 0.8) {
    const out = toCanvas(bounds.width * scale, bounds.height * scale);
    out.g.drawImage(work.canvas, bounds.x, bounds.y, bounds.width, bounds.height, 0, 0, out.canvas.width, out.canvas.height);
    let blob = await encode(out.canvas, "image/webp");
    // Browsers without a WebP encoder answer with PNG: fine for a cutout, wasteful for a photo.
    if (blob?.type !== "image/webp" && kind === "photo") blob = await encode(out.canvas, "image/jpeg");
    if (!blob) throw new Error(`"${file.name}" could not be converted.`);
    if (blob.size > MAX_UPLOAD_BYTES) continue;

    const ext = blob.type === "image/webp" ? "webp" : blob.type === "image/jpeg" ? "jpg" : "png";
    const body = new FormData();
    body.append("file", new File([blob], `hero.${ext}`, { type: blob.type }));
    const res = await fetch("/api/admin/upload", { method: "POST", body });
    const data = (await res.json().catch(() => ({}))) as { ok?: boolean; url?: string; error?: string };
    if (!res.ok || !data.ok || !data.url) throw new Error(data.error || "Image upload failed.");
    return { url: data.url, width: out.canvas.width, height: out.canvas.height, kind, focusX };
  }
  throw new Error(`"${file.name}" is too large to upload.`);
}
