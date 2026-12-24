import { z } from "zod";
import { mulberry32, pick, randomSeed } from "./prng";

/**
 * Image-based hero layouts. They are ordinary hero variant ids stored in `layoutConfig.hero`; the uploaded
 * images and their placement live next to it on the partner (`heroMedia`), so changing layout never loses them.
 * The generator does not pick these ids: they are chosen in the admin once a partner has images.
 */

export type HeroImageKind = "cutout" | "photo";
export type HeroPosition = "left" | "center" | "right";

export interface HeroImage {
  id: string;
  url: string;
  width: number;
  height: number;
  /** Detected from the pixels at upload time. */
  kind: HeroImageKind;
  /** Manual override of the detection. */
  kindOverride?: HeroImageKind | null;
  /** Where the subject sits across a photo (0 = left edge, 1 = right edge): crops keep it, text avoids it. */
  focusX?: number;
}

export interface HeroMedia {
  images: HeroImage[];
  activeImageId: string | null;
  /** null = the layout's own default. */
  position: HeroPosition | null;
  /** Percent. Cutouts 50-110, photos 100-160 (a photo always fills its frame). */
  scale: number;
  offsetX: number;
  offsetY: number;
  showStats: boolean;
}

export const MAX_HERO_IMAGES = 8;

export const EMPTY_HERO_MEDIA: HeroMedia = {
  images: [],
  activeImageId: null,
  position: null,
  scale: 100,
  offsetX: 0,
  offsetY: 0,
  showStats: true,
};

export type ImageHeroLayout = "split-right" | "split-left" | "center" | "giant" | "circle" | "full" | "framed" | "bold";

export interface ImageHeroSpec {
  id: string;
  layout: ImageHeroLayout;
  label: string;
  description: string;
  /** Whether a photo with a background is allowed (cutouts always are). */
  photo: boolean;
  /** Allowed positions; the first is the default. */
  positions: readonly HeroPosition[];
  stats: boolean;
}

export const IMAGE_HEROES: readonly ImageHeroSpec[] = [
  { id: "hero_img1", layout: "split-right", label: "Split Right", description: "Text left, person rising on the right", photo: true, positions: ["center", "left", "right"], stats: true },
  { id: "hero_img2", layout: "split-left", label: "Split Left", description: "Person rising on the left, text right", photo: true, positions: ["center", "left", "right"], stats: true },
  { id: "hero_img3", layout: "center", label: "Center Stage", description: "Person in the middle, short text on both sides", photo: false, positions: ["center"], stats: false },
  { id: "hero_img4", layout: "giant", label: "Giant Name", description: "Huge name behind the person, small text in the corners", photo: false, positions: ["center"], stats: false },
  { id: "hero_img5", layout: "circle", label: "Circle Backdrop", description: "Person in front of a coloured circle", photo: false, positions: ["right", "left"], stats: true },
  { id: "hero_img6", layout: "full", label: "Full Bleed", description: "Photo across the whole hero, text on the emptier side", photo: true, positions: ["right", "center", "left"], stats: true },
  { id: "hero_img7", layout: "framed", label: "Framed Card", description: "Photo in an arched frame beside the text", photo: true, positions: ["right", "left"], stats: true },
  { id: "hero_img8", layout: "bold", label: "Bold Color", description: "Solid brand colour, large type and a stats row", photo: false, positions: ["right", "left"], stats: true },
];

export function findImageHero(id: string | null | undefined): ImageHeroSpec | undefined {
  return IMAGE_HEROES.find((h) => h.id === id);
}

export function heroImageKind(image: Pick<HeroImage, "kind" | "kindOverride">): HeroImageKind {
  return image.kindOverride ?? image.kind;
}

export function supportsImage(spec: ImageHeroSpec, image: HeroImage): boolean {
  return spec.photo || heroImageKind(image) === "cutout";
}

/** The image a layout shows: the chosen one, else the first it supports, else none (text-only hero). */
export function resolveHeroImage(spec: ImageHeroSpec, media: HeroMedia | null | undefined): HeroImage | null {
  const usable = (media?.images ?? []).filter((i) => supportsImage(spec, i));
  return usable.find((i) => i.id === media?.activeImageId) ?? usable[0] ?? null;
}

export function resolveHeroPosition(spec: ImageHeroSpec, media: HeroMedia, image: HeroImage | null): HeroPosition {
  if (media.position && spec.positions.includes(media.position)) return media.position;
  if (spec.layout === "full" && image?.focusX !== undefined) {
    return image.focusX < 0.4 ? "left" : image.focusX > 0.6 ? "right" : "center";
  }
  return spec.positions[0];
}

export interface HeroCombo {
  variantId: string;
  imageId: string;
}

/** Random layout + image that work together and differ from the current pair. Null when there is no other pair. */
export function pickHeroCombo(media: HeroMedia, current: Partial<HeroCombo>, seed = randomSeed()): HeroCombo | null {
  const combos = IMAGE_HEROES.flatMap((spec) =>
    media.images.filter((i) => supportsImage(spec, i)).map((i) => ({ variantId: spec.id, imageId: i.id }))
  ).filter((c) => c.variantId !== current.variantId || c.imageId !== current.imageId);
  return combos.length ? pick(mulberry32(seed), combos) : null;
}

const KindSchema = z.enum(["cutout", "photo"]);
const PositionSchema = z.enum(["left", "center", "right"]);

export const HeroMediaSchema = z
  .object({
    images: z
      .array(
        z.object({
          id: z.string().regex(/^[\w-]{1,64}$/),
          // One of our uploads (/uploads/...) or an https image URL (Cloudinary), like the logo.
          url: z
            .string()
            .max(500)
            .refine((u) => /^\/uploads\/[\w.-]+$/.test(u) || (/^https:\/\//i.test(u) && z.string().url().safeParse(u).success), "Invalid image URL"),
          width: z.number().int().min(1).max(10000),
          height: z.number().int().min(1).max(10000),
          kind: KindSchema,
          kindOverride: KindSchema.nullish(),
          focusX: z.number().min(0).max(1).optional(),
        })
      )
      .max(MAX_HERO_IMAGES, `At most ${MAX_HERO_IMAGES} hero images allowed`),
    activeImageId: z.string().max(64).nullable(),
    position: PositionSchema.nullable(),
    scale: z.number().min(50).max(160),
    offsetX: z.number().min(-50).max(50),
    offsetY: z.number().min(-50).max(50),
    showStats: z.boolean(),
  })
  .refine((m) => new Set(m.images.map((i) => i.id)).size === m.images.length, "Duplicate image id")
  .refine((m) => m.activeImageId === null || m.images.some((i) => i.id === m.activeImageId), "Unknown active image");

export const HeroImageSaveSchema = z.object({
  variantId: z.string().refine((id) => Boolean(findImageHero(id)), "Unknown hero layout"),
  media: HeroMediaSchema,
});
