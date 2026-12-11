import type { AnimationStyle, ProMotionPresetId } from "./types";

export interface ProMotionPreset {
  id: ProMotionPresetId;
  label: string;
  baseAnimationStyle: AnimationStyle;
  durationMs: number;
  distancePx: number;
  blurPx: number;
  easing: string;
  hoverLift: boolean;
}

export const PRO_MOTION_PRESETS: Record<ProMotionPresetId, ProMotionPreset> = {
  "editorial-calm": {
    id: "editorial-calm",
    label: "Editorial Calm",
    baseAnimationStyle: "soft-fade",
    durationMs: 520,
    distancePx: 10,
    blurPx: 0,
    easing: "cubic-bezier(0.22, 1, 0.36, 1)",
    hoverLift: false,
  },
  "crisp-minimal": {
    id: "crisp-minimal",
    label: "Crisp Minimal",
    baseAnimationStyle: "soft-fade",
    durationMs: 360,
    distancePx: 6,
    blurPx: 0,
    easing: "cubic-bezier(0.2, 0.8, 0.2, 1)",
    hoverLift: false,
  },
  "technical-snap": {
    id: "technical-snap",
    label: "Technical Snap",
    baseAnimationStyle: "bold-slide",
    durationMs: 280,
    distancePx: 8,
    blurPx: 0,
    easing: "cubic-bezier(0.16, 1, 0.3, 1)",
    hoverLift: false,
  },
  "cinematic-rise": {
    id: "cinematic-rise",
    label: "Cinematic Rise",
    baseAnimationStyle: "blur-stagger",
    durationMs: 680,
    distancePx: 18,
    blurPx: 4,
    easing: "cubic-bezier(0.22, 1, 0.36, 1)",
    hoverLift: true,
  },
  "warm-glide": {
    id: "warm-glide",
    label: "Warm Glide",
    baseAnimationStyle: "soft-fade",
    durationMs: 560,
    distancePx: 12,
    blurPx: 0,
    easing: "cubic-bezier(0.25, 1, 0.5, 1)",
    hoverLift: true,
  },
  "spring-snappy": {
    id: "spring-snappy",
    label: "Spring Snappy",
    baseAnimationStyle: "bold-slide",
    durationMs: 420,
    distancePx: 14,
    blurPx: 0,
    easing: "cubic-bezier(0.34, 1.35, 0.64, 1)",
    hoverLift: true,
  },
};

export function getProMotionPreset(id?: ProMotionPresetId | null): ProMotionPreset | null {
  if (!id) return null;
  return PRO_MOTION_PRESETS[id] ?? null;
}
