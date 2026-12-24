"use client";

// Its own file, loaded wherever the hero is drawn, so the layouts never show without their styles.
import "../sections/hero-image.css";
import { useLayoutEffect, useMemo, useRef, useState, type ChangeEvent, type CSSProperties, type ReactNode } from "react";
import { ImagePlus, RefreshCw, RotateCcw, Shuffle, Trash2 } from "lucide-react";
import { HERO_IMAGE_ACCEPT, uploadHeroImage } from "@/lib/hero-image-upload";
import {
  EMPTY_HERO_MEDIA,
  findImageHero,
  heroImageKind,
  IMAGE_HEROES,
  MAX_HERO_IMAGES,
  pickHeroCombo,
  resolveHeroImage,
  resolveHeroPosition,
  supportsImage,
  type HeroImage,
  type HeroImageKind,
  type HeroMedia,
} from "@/lib/page-builder/image-heroes";
import type { HeroContent, LayoutConfig, SectionHistoryMap } from "@/lib/page-builder/types";
import { ImageHeroBand } from "../sections/hero-image";
import type { PageContext } from "../sections/types";

const DEFAULT_PLACEMENT = { position: null, scale: 100, offsetX: 0, offsetY: 0 } as const;
const BTN =
  "inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border border-hairline bg-card px-3 py-1.5 text-xs font-semibold text-ink transition hover:border-accent disabled:opacity-40";

/** Draws children at a real page width and scales the result down to the available space. */
function ScaledPreview({ width, children }: { width: number; children: ReactNode }) {
  const outer = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState({ scale: 0, height: 0 });

  useLayoutEffect(() => {
    const measure = () => {
      if (!outer.current || !inner.current) return;
      const scale = Math.min(1, outer.current.clientWidth / width);
      setBox({ scale, height: inner.current.offsetHeight * scale });
    };
    measure();
    const observer = new ResizeObserver(measure);
    if (outer.current) observer.observe(outer.current);
    if (inner.current) observer.observe(inner.current);
    return () => observer.disconnect();
  }, [width]);

  return (
    <div ref={outer} className="w-full overflow-hidden" style={{ height: box.height || undefined }} inert>
      <div
        ref={inner}
        style={{ width, transform: `scale(${box.scale})`, transformOrigin: "0 0", marginInline: box.scale === 1 ? "auto" : undefined }}
      >
        {children}
      </div>
    </div>
  );
}

function Slider({ label, value, min, max, onChange }: { label: string; value: number; min: number; max: number; onChange: (v: number) => void }) {
  return (
    <label className="block text-xs text-mute">
      <span className="flex justify-between">
        {label} <span className="font-mono text-ink">{value}%</span>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="mt-1 h-8 w-full accent-[var(--accent)]"
      />
    </label>
  );
}

export interface ImageHeroControlsProps {
  partnerId: string;
  currentHeroId: string;
  heroMedia: HeroMedia | null;
  content: HeroContent;
  ctx: PageContext;
  /** Attributes and variables that give the preview the partner's own theme. */
  themeProps: { style: CSSProperties; [dataAttribute: `data-${string}`]: string | undefined };
  onSaved: (data: { layoutConfig?: LayoutConfig; sectionHistory?: SectionHistoryMap; heroMedia: HeroMedia }) => void;
}

/** Admin / sub-admin: upload hero images, then shuffle or pick a layout, place the image and save. */
export function ImageHeroControls({ partnerId, currentHeroId, heroMedia, content, ctx, themeProps, onSaved }: ImageHeroControlsProps) {
  const [media, setMedia] = useState<HeroMedia>(heroMedia ?? EMPTY_HERO_MEDIA);
  // Null follows the saved page, so Undo / Reset in the section list below stays in step.
  const [draftId, setDraftId] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState<"upload" | "save" | null>(null);
  const [message, setMessage] = useState<{ error: boolean; text: string } | null>(null);
  const [device, setDevice] = useState<"desktop" | "mobile">("desktop");
  const addInput = useRef<HTMLInputElement>(null);
  const replaceInput = useRef<HTMLInputElement>(null);

  const savedSpec = findImageHero(currentHeroId);
  const spec = findImageHero(draftId) ?? savedSpec ?? IMAGE_HEROES[0];
  const image = resolveHeroImage(spec, media);
  const kind = image ? heroImageKind(image) : null;
  const selected = media.images.find((i) => i.id === media.activeImageId) ?? image;
  const position = resolveHeroPosition(spec, media, image);

  const update = (patch: Partial<HeroMedia>) => {
    setMedia((m) => ({ ...m, ...patch }));
    setDirty(true);
    setMessage(null);
  };
  const chooseLayout = (id: string) => {
    setDraftId(id);
    update({ ...DEFAULT_PLACEMENT });
  };

  const upload = async (files: File[], replaceId?: string) => {
    if (!files.length) return;
    setBusy("upload");
    setMessage(null);
    const errors: string[] = [];
    let room = MAX_HERO_IMAGES - media.images.length;
    for (const file of files) {
      if (!replaceId && room <= 0) {
        errors.push(`Only ${MAX_HERO_IMAGES} images can be stored.`);
        break;
      }
      try {
        const next: HeroImage = { id: replaceId ?? crypto.randomUUID(), ...(await uploadHeroImage(file)) };
        room--;
        setMedia((m) => ({
          ...m,
          ...DEFAULT_PLACEMENT,
          images: replaceId ? m.images.map((i) => (i.id === replaceId ? next : i)) : [...m.images, next],
          activeImageId: next.id,
        }));
        setDirty(true);
        // Never leave a photo selected on a cutout-only layout: it would not be shown.
        if (!supportsImage(spec, next)) setDraftId(IMAGE_HEROES[0].id);
      } catch (e) {
        errors.push(e instanceof Error ? e.message : "Image upload failed.");
      }
    }
    if (errors.length) setMessage({ error: true, text: errors.join(" ") });
    setBusy(null);
  };
  const onFiles = (e: ChangeEvent<HTMLInputElement>, replaceId?: string) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = "";
    void upload(files, replaceId);
  };

  const chooseImage = (next: HeroImage) => {
    if (!supportsImage(spec, next)) setDraftId(IMAGE_HEROES[0].id);
    update({ activeImageId: next.id, ...DEFAULT_PLACEMENT });
  };
  const removeImage = (id: string) => {
    const images = media.images.filter((i) => i.id !== id);
    update({ images, activeImageId: media.activeImageId === id ? (images[0]?.id ?? null) : media.activeImageId, ...DEFAULT_PLACEMENT });
  };
  const setKind = (value: HeroImageKind | "auto") => {
    if (!selected) return;
    const next: HeroImage = { ...selected, kindOverride: value === "auto" ? null : value };
    if (!supportsImage(spec, next)) setDraftId(IMAGE_HEROES[0].id);
    update({ images: media.images.map((i) => (i.id === next.id ? next : i)), activeImageId: next.id, ...DEFAULT_PLACEMENT });
  };

  const shuffle = () => {
    const combo = pickHeroCombo(media, { variantId: spec.id, imageId: image?.id });
    if (!combo) {
      setMessage({ error: false, text: "No other layout and image pair is available. Upload another image to get more." });
      return;
    }
    setDraftId(combo.variantId);
    update({ activeImageId: combo.imageId, ...DEFAULT_PLACEMENT });
  };

  const save = async () => {
    setBusy("save");
    setMessage(null);
    try {
      const res = await fetch(`/api/admin/partners/${partnerId}/hero-image`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ variantId: spec.id, media: { ...media, activeImageId: image?.id ?? media.activeImageId } }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        layoutConfig?: LayoutConfig;
        sectionHistory?: SectionHistoryMap;
        heroMedia?: HeroMedia;
      };
      if (!res.ok || !data.ok || !data.heroMedia) {
        setMessage({ error: true, text: data.error ?? "Could not save the hero." });
        return;
      }
      setMedia(data.heroMedia);
      setDraftId(null);
      setDirty(false);
      setMessage({ error: false, text: `Saved. Visitors now see ${spec.label}.` });
      onSaved({ layoutConfig: data.layoutConfig, sectionHistory: data.sectionHistory, heroMedia: data.heroMedia });
    } catch {
      setMessage({ error: true, text: "Network error while saving the hero." });
    } finally {
      setBusy(null);
    }
  };

  const band = (variantId: string) => (
    <div {...themeProps} className="bg-bg text-ink">
      <ImageHeroBand content={content} ctx={{ ...ctx, imageHero: { variantId, media, stats: ctx.imageHero?.stats ?? [] } }} />
    </div>
  );
  const thumbs = useMemo(
    () => IMAGE_HEROES.map((h) => ({ spec: h, usable: media.images.length === 0 || media.images.some((i) => supportsImage(h, i)) })),
    [media.images]
  );

  return (
    <div className="space-y-4 rounded-xl border border-hairline bg-bg p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h4 className="text-sm font-semibold text-ink">Image Hero</h4>
          <p className="text-xs text-mute">
            {savedSpec ? `Live now: ${savedSpec.label}.` : "Not used on this page yet."} The form sits in its own section below.
          </p>
        </div>
        <button type="button" onClick={shuffle} disabled={busy !== null || media.images.length === 0} className={BTN}>
          <Shuffle className="size-3.5" aria-hidden="true" /> Shuffle image hero
        </button>
      </div>

      {/* Images */}
      <div className="space-y-2">
        <span className="block text-xs font-semibold text-ink">
          Images <span className="font-normal text-mute">({media.images.length}/{MAX_HERO_IMAGES})</span>
        </span>
        <div className="flex flex-wrap gap-2">
          {media.images.map((i, n) => (
            <button
              key={i.id}
              type="button"
              aria-pressed={selected?.id === i.id}
              aria-label={`Use image ${n + 1} (${heroImageKind(i) === "cutout" ? "cutout" : "photo"})`}
              disabled={busy !== null}
              onClick={() => chooseImage(i)}
              className={`relative size-20 overflow-hidden rounded-lg border bg-bg-alt ${selected?.id === i.id ? "border-accent ring-2 ring-accent/40" : "border-hairline"}`}
            >
              <img src={i.url} alt="" className="size-full object-contain" />
              <span className="absolute inset-x-0 bottom-0 bg-card/90 text-[10px] font-semibold text-ink">
                {heroImageKind(i) === "cutout" ? "Cutout" : "Photo"}
              </span>
            </button>
          ))}
          {media.images.length < MAX_HERO_IMAGES && (
            <button
              type="button"
              disabled={busy !== null}
              onClick={() => addInput.current?.click()}
              className="flex size-20 flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-hairline-strong text-[11px] font-semibold text-mute hover:border-accent hover:text-ink disabled:opacity-40"
            >
              <ImagePlus className="size-4" aria-hidden="true" />
              {busy === "upload" ? "Uploading…" : "Add images"}
            </button>
          )}
        </div>
        <input ref={addInput} type="file" accept={HERO_IMAGE_ACCEPT} multiple hidden onChange={(e) => onFiles(e)} />
        <input ref={replaceInput} type="file" accept={HERO_IMAGE_ACCEPT} hidden onChange={(e) => selected && onFiles(e, selected.id)} />

        {selected ? (
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" disabled={busy !== null} onClick={() => replaceInput.current?.click()} className={BTN}>
              <RefreshCw className="size-3.5" aria-hidden="true" /> Replace
            </button>
            <button type="button" disabled={busy !== null} onClick={() => removeImage(selected.id)} className={BTN}>
              <Trash2 className="size-3.5" aria-hidden="true" /> Remove
            </button>
            <label className="flex items-center gap-2 text-xs text-mute">
              Image type
              <select
                value={selected.kindOverride ?? "auto"}
                onChange={(e) => setKind(e.target.value as HeroImageKind | "auto")}
                className="min-h-[44px] rounded-lg border border-hairline bg-card px-2.5 text-xs text-ink"
              >
                <option value="auto">Auto ({selected.kind === "cutout" ? "transparent cutout" : "photo"})</option>
                <option value="cutout">Transparent cutout</option>
                <option value="photo">Photo with background</option>
              </select>
            </label>
          </div>
        ) : (
          <p className="text-xs text-mute">PNG, JPG or WebP. Transparent cutouts work in every layout. Without an image the hero shows text only.</p>
        )}
      </div>

      {/* Layouts */}
      <div className="space-y-2">
        <span className="block text-xs font-semibold text-ink">Layout</span>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {thumbs.map(({ spec: h, usable }) => {
            const fits = usable && (!selected || supportsImage(h, selected));
            return (
              // The preview holds the hero's own button, so the picker button lies over it instead of around it.
              <div
                key={h.id}
                className={`relative overflow-hidden rounded-lg border bg-card ${fits ? "" : "opacity-40"} ${spec.id === h.id ? "border-accent ring-2 ring-accent/40" : "border-hairline hover:border-accent"}`}
              >
                <div className="h-16 overflow-hidden" aria-hidden="true">
                  <ScaledPreview width={1200}>{band(h.id)}</ScaledPreview>
                </div>
                <span className="block px-2 pt-1.5 text-[11px] font-semibold text-ink">{h.label}</span>
                <span className="block px-2 pb-1.5 text-[10px] text-mute">{h.photo ? "Cutout or photo" : "Cutout only"}</span>
                <button
                  type="button"
                  aria-label={`${h.label} layout`}
                  aria-pressed={spec.id === h.id}
                  disabled={!fits || busy !== null}
                  title={fits ? h.description : `${h.label} needs a transparent cutout`}
                  onClick={() => chooseLayout(h.id)}
                  className="absolute inset-0 z-10 rounded-lg focus-visible:outline-2 focus-visible:outline-accent"
                />
              </div>
            );
          })}
        </div>
      </div>

      {/* Live preview */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-ink">Live preview: {spec.label}</span>
          <div className="flex gap-1" role="group" aria-label="Preview size">
            {(["desktop", "mobile"] as const).map((d) => (
              <button
                key={d}
                type="button"
                aria-pressed={device === d}
                onClick={() => setDevice(d)}
                className={`min-h-[36px] rounded-lg border px-3 text-xs capitalize ${device === d ? "border-accent font-semibold text-ink" : "border-hairline text-mute"}`}
              >
                {d}
              </button>
            ))}
          </div>
        </div>
        <div data-testid="image-hero-preview" className="overflow-hidden rounded-lg border border-hairline">
          <ScaledPreview key={device} width={device === "desktop" ? 1280 : 390}>
            {band(spec.id)}
          </ScaledPreview>
        </div>
      </div>

      {/* Placement */}
      {image && (
        <div className="space-y-3">
          {spec.positions.length > 1 && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-mute">Image position</span>
              {(["left", "center", "right"] as const)
                .filter((p) => spec.positions.includes(p))
                .map((p) => (
                  <button
                    key={p}
                    type="button"
                    aria-pressed={position === p}
                    onClick={() => update({ position: p })}
                    className={`min-h-[44px] rounded-lg border px-3 text-xs capitalize ${position === p ? "border-accent bg-accent/5 font-semibold text-ink" : "border-hairline text-mute"}`}
                  >
                    {p}
                  </button>
                ))}
            </div>
          )}
          <div className="grid gap-3 sm:grid-cols-3">
            <Slider
              label="Size"
              value={kind === "cutout" ? Math.min(110, media.scale) : Math.max(100, media.scale)}
              min={kind === "cutout" ? 50 : 100}
              max={kind === "cutout" ? 110 : 160}
              onChange={(scale) => update({ scale })}
            />
            <Slider label="Horizontal" value={media.offsetX} min={-50} max={50} onChange={(offsetX) => update({ offsetX })} />
            <Slider
              label={kind === "cutout" ? "Lower into edge" : "Vertical"}
              value={kind === "cutout" ? Math.max(0, media.offsetY) : media.offsetY}
              min={kind === "cutout" ? 0 : -50}
              max={50}
              onChange={(offsetY) => update({ offsetY })}
            />
          </div>
          <button type="button" onClick={() => update({ ...DEFAULT_PLACEMENT })} className={BTN}>
            <RotateCcw className="size-3.5" aria-hidden="true" /> Reset placement
          </button>
        </div>
      )}

      {spec.stats && (
        <label className="flex min-h-[44px] items-center gap-2 text-xs text-ink">
          <input type="checkbox" checked={media.showStats} onChange={(e) => update({ showStats: e.target.checked })} className="size-4 accent-[var(--accent)]" />
          Show the stats row
        </label>
      )}

      {message && (
        <p role={message.error ? "alert" : "status"} className={`text-xs ${message.error ? "text-down" : "text-ink"}`}>
          {message.text}
        </p>
      )}
      <button
        type="button"
        onClick={save}
        disabled={busy !== null || (!dirty && Boolean(savedSpec))}
        className="min-h-[44px] w-full rounded-lg bg-accent px-4 py-2 text-xs font-semibold text-accent-ink hover:opacity-90 disabled:opacity-40"
      >
        {busy === "save" ? "Saving…" : savedSpec && !dirty ? "Saved" : "Save image hero"}
      </button>
    </div>
  );
}
