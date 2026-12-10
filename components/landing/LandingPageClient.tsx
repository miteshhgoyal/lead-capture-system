"use client";

import Link from "next/link";
import dynamic from "next/dynamic";
import type { CSSProperties } from "react";
import type {
  AnimationStyle,
  Backdrop,
  ButtonStyle,
  LayoutConfig,
  SectionKey,
  Surface,
  TypeStyle,
} from "@/lib/page-builder/types";
import { AnimationProvider, useAnimationPreset } from "./motion";
import { PageBackdrop } from "./fx/PageBackdrop";
import type { ResolvedPage } from "./page-context";
import { RenderSection } from "./registry";

const ProSectionAddon = dynamic(() =>
  import("./pro/ProSectionAddon").then((m) => m.ProSectionAddon)
);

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
  proWidgets?: Partial<Record<SectionKey, string>>;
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
  proWidgets,
}: Omit<LandingPageClientProps, "animationStyle">) {
  const preset = useAnimationPreset();
  const style = resolved.themeVars as CSSProperties;
  const { order, content, ctx } = resolved;
  const render = (k: SectionKey) => {
    const vid = layoutConfig[k];
    const addon = !vid?.includes("_pro") ? proWidgets?.[k] : undefined;
    if (!addon) {
      return <RenderSection key={k} name={k} variantId={vid} content={content[k]} ctx={ctx} />;
    }
    return (
      <div key={k}>
        <RenderSection name={k} variantId={vid} content={content[k]} ctx={ctx} />
        <ProSectionAddon section={k} widgetId={addon} content={content[k]} ctx={ctx} />
      </div>
    );
  };

  return (
    <div
      className="min-h-screen bg-bg text-ink transition-colors duration-300"
      style={style}
      data-btn={buttonStyle}
      data-type={typeStyle}
      data-anim={preset.style}
      data-lift={String(preset.hoverLift)}
      data-surface={surface ?? "solid"}
      data-pro-theme={isPro ? "true" : undefined}
    >
      {/* One shared atmosphere under every section (themeConfig.backdrop; "blobs" = the original glow) */}
      <PageBackdrop kind={backdrop} />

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
      {/* Same stacking as <main>, so the fixed backdrop never paints over the footer */}
      <div className="relative z-10">{order.filter((k) => k === "footer").map(render)}</div>
    </div>
  );
}

/** Thin client shell: receives server-resolved page data so generator & content pools stay out of client JS. */
export function LandingPageClient(props: LandingPageClientProps) {
  return (
    <AnimationProvider style={props.animationStyle}>
      <PageBody
        resolved={props.resolved}
        layoutConfig={props.layoutConfig}
        buttonStyle={props.buttonStyle}
        typeStyle={props.typeStyle}
        backdrop={props.backdrop}
        surface={props.surface}
        formMode={props.formMode}
        isPro={props.isPro}
        proWidgets={props.proWidgets}
      />
    </AnimationProvider>
  );
}
