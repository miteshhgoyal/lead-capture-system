"use client";

import { createContext, useContext, useMemo, type ReactNode } from "react";
import type { AnimationStyle } from "@/lib/page-builder/types";
import { ANIMATION_PRESETS, getAnimationPreset, type AnimationPreset } from "./presets";

const AnimationContext = createContext<AnimationPreset>(ANIMATION_PRESETS.none);

export function AnimationProvider({ style, gsap = false, children }: { style: AnimationStyle | undefined | null; gsap?: boolean; children: ReactNode }) {
  const preset = useMemo(() => {
    const base = getAnimationPreset(style);
    // When GSAP drives the entrances, the CSS reveal and text effects stand down so nothing moves twice.
    return gsap ? { ...base, reveal: "none" as const, text: "none" as const, parallax: false } : base;
  }, [style, gsap]);
  return <AnimationContext.Provider value={preset}>{children}</AnimationContext.Provider>;
}

/** The active animation preset for this page (theme_config.animation_style). */
export function useAnimationPreset(): AnimationPreset {
  return useContext(AnimationContext);
}
