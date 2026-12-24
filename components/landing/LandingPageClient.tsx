"use client";

import Link from "next/link";
import { useRef, type CSSProperties } from "react";
import type {
  AnimationStyle,
  Backdrop,
  BandHeightRhythm,
  ButtonStyle,
  ComponentVariantMap,
  LayoutConfig,
  SectionKey,
  Surface,
  SurfaceMode,
  TypeStyle,
} from "@/lib/page-builder/types";
import { AnimationProvider, useAnimationPreset } from "./motion";
import { GsapMotion } from "./motion/GsapMotion";
import { PageBackdrop } from "./fx/PageBackdrop";
import type { ResolvedPage } from "./page-context";
import { RenderSection } from "./registry";

export interface LandingPageClientProps {
  resolved: Pick<ResolvedPage, "order" | "content" | "ctx" | "themeVars">;
  layoutConfig: LayoutConfig;
  animationStyle: AnimationStyle;
  buttonStyle: ButtonStyle;
  typeStyle: TypeStyle;
  backdrop?: Backdrop;
  surface?: Surface;
  formMode?: "lead" | "partner";
  isPro?: boolean;
  styleId?: string;
  surfaceMode?: SurfaceMode;
  sectionRhythm?: Partial<Record<SectionKey, BandHeightRhythm>>;
  invertedSections?: readonly SectionKey[];
  variantConfig?: ComponentVariantMap;
}

function PageBody({
  resolved,
  layoutConfig,
  buttonStyle,
  typeStyle,
  backdrop,
  surface,
  formMode = "lead",
  isPro = false,
  styleId,
  surfaceMode,
  sectionRhythm,
  invertedSections,
  variantConfig,
  animationStyle,
}: LandingPageClientProps) {
  const preset = useAnimationPreset();
  const rootRef = useRef<HTMLDivElement>(null);
  const style = resolved.themeVars as CSSProperties;
  const { order, content, ctx } = resolved;
  const invertedSet = new Set(invertedSections ?? ctx.invertedSections ?? []);

  // Every second band after the hero gets a tint; inverted bands keep their own colour.
  const toned = order.filter((k) => k !== "navbar" && k !== "footer" && k !== "hero" && !invertedSet.has(k));

  const render = (k: SectionKey) => {
    const tone = isPro && toned.includes(k) ? (toned.indexOf(k) % 2 === 1 ? "alt" : "base") : undefined;
    const vid = layoutConfig[k];
    const isInverted = isPro && invertedSet.has(k) && k !== "navbar" && k !== "footer";
    const rhythm = isPro ? sectionRhythm?.[k] : undefined;

    // An image hero owns its spacing: rhythm padding would lift the image off the hero edge.
    const bare = k === "hero" && Boolean(ctx.imageHero);
    if (bare || (!isInverted && !rhythm && !tone)) {
      return <RenderSection key={k} name={k} variantId={vid} content={content[k]} ctx={ctx} />;
    }

    return (
      <div
        key={k}
        data-band-inverted={isInverted ? "true" : undefined}
        data-rhythm={rhythm}
        data-tone={tone}
        className={isInverted ? "pro-band-inverted w-full" : undefined}
      >
        <RenderSection name={k} variantId={vid} content={content[k]} ctx={ctx} />
      </div>
    );
  };

  return (
    <div
      ref={rootRef}
      data-gsap={isPro && animationStyle !== "none" ? "pending" : undefined}
      className={`min-h-screen bg-bg text-ink transition-colors duration-300 ${
        surfaceMode === "dark" ? "dark" : ""
      }`.trim()}
      style={style}
      data-btn={buttonStyle}
      data-type={typeStyle}
      data-anim={preset.style}
      data-lift={String(preset.hoverLift)}
      data-surface={surface ?? "solid"}
      data-pro-theme={isPro ? "true" : undefined}
      data-pro-style={isPro && styleId ? styleId : undefined}
      data-surface-mode={isPro && surfaceMode ? surfaceMode : undefined}
    >
      <GsapMotion rootRef={rootRef} style={animationStyle} />
      <PageBackdrop kind={backdrop} isPro={isPro} variantConfig={variantConfig} />

      {formMode === "partner" && (
        <div className="relative z-20 border-b border-hairline bg-card/80 px-4 py-2 text-center text-xs text-mute backdrop-blur">
          Already a partner?{" "}
          <Link href="/partner/login" className="font-semibold text-accent hover:underline">
            Sign in to your portal
          </Link>
        </div>
      )}
      {order.filter((k) => k === "navbar").map(render)}
      <main className="relative z-10">{order.filter((k) => k !== "navbar" && k !== "footer").map(render)}</main>
      <div className="relative z-10">{order.filter((k) => k === "footer").map(render)}</div>
    </div>
  );
}

/** Thin client shell: receives server-resolved page data so generator & content pools stay out of client JS. */
export function LandingPageClient(props: LandingPageClientProps) {
  return (
    <AnimationProvider style={props.animationStyle} gsap>
      <PageBody
        animationStyle={props.animationStyle}
        resolved={props.resolved}
        layoutConfig={props.layoutConfig}
        buttonStyle={props.buttonStyle}
        typeStyle={props.typeStyle}
        backdrop={props.backdrop}
        surface={props.surface}
        formMode={props.formMode}
        isPro={props.isPro}
        styleId={props.styleId}
        surfaceMode={props.surfaceMode}
        sectionRhythm={props.sectionRhythm}
        invertedSections={props.invertedSections}
        variantConfig={props.variantConfig}
      />
    </AnimationProvider>
  );
}
