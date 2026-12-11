"use client";

import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { checkPageCompatibility } from "@/lib/page-builder/compatibility";
import { PRO_REGISTRY } from "@/lib/page-builder/pro-registry";
import { findStyleSpec, PRO_STYLES } from "@/lib/page-builder/styles";
import { buildThemeVars, LEGACY_THEME } from "@/lib/page-builder/theme";
import { SECTION_KEYS, type Backdrop, type LayoutConfig, type ThemeConfig } from "@/lib/page-builder/types";
import { PageBackdrop } from "../fx/PageBackdrop";
import { HeroHeadline } from "../pro/headlines/HeroHeadline";
import { ModuleCardDeck } from "../pro/visuals/ModuleCardDeck";
import { OrbitCardRing } from "../pro/visuals/OrbitCardRing";
import { ScrollExpandFrame } from "../pro/visuals/ScrollExpandFrame";
import { SessionFlowCanvas } from "../pro/visuals/SessionFlowCanvas";
import { WorkshopTicketPass } from "../pro/visuals/WorkshopTicketPass";
import { AsciiMonogramAccent } from "../pro/visuals/AsciiMonogramAccent";
import { TestimonialReactions } from "../pro/proof/TestimonialReactions";
import { HelpfulToggle } from "../pro/proof/HelpfulToggle";
import { DeliverablesStack } from "../pro/proof/DeliverablesStack";
import { SyllabusCoverageMeter } from "../pro/widgets/SyllabusCoverageMeter";
import { SkillMixChart } from "../pro/widgets/SkillMixChart";
import { CourseCompareSwap } from "../pro/widgets/CourseCompareSwap";
import { OutcomeChecklistDeck } from "../pro/widgets/OutcomeChecklistDeck";
import { DisciplineCurveCard } from "../pro/widgets/DisciplineCurveCard";
import { CurvedOutcomeMarquee } from "../pro/widgets/CurvedOutcomeMarquee";
import { KeywordCascade } from "../pro/widgets/KeywordCascade";
import { ElasticTopicPills } from "../pro/widgets/ElasticTopicPills";
import { FlashcardReviewDeck } from "../pro/widgets/FlashcardReviewDeck";
import { BeforeAfterFrameworkReveal } from "../pro/widgets/BeforeAfterFrameworkReveal";
import { SessionAgendaTimeline } from "../pro/widgets/SessionAgendaTimeline";
import { MentorStickerBoard } from "../pro/proof/MentorStickerBoard";
import { WorkflowToolsMarquee } from "../pro/widgets/WorkflowToolsMarquee";
import { RenderSection } from "../registry";
import { resolvePage, type PagePlan } from "../page-context";
import { buildContent, LEGACY_SECTION_ORDER } from "@/lib/page-builder/generate";
import { DEFAULT_SETTINGS } from "@/lib/defaults";

const TEST_COLORS = [
  { label: "Vivid Blue", value: "#004fec" },
  { label: "Pale Yellow", value: "#fef08a" },
  { label: "Near Black", value: "#0a0a0a" },
  { label: "Emerald", value: "#059669" },
] as const;

export function ProLibraryPreview({ initialStyleId }: { initialStyleId: string }) {
  const [styleId, setStyleId] = useState(initialStyleId);
  const [color, setColor] = useState("#004fec");
  const [mode, setMode] = useState<"light" | "dark">("light");
  const [viewport, setViewport] = useState<"1440" | "375">("1440");
  const [backdropOverride, setBackdropOverride] = useState<Backdrop | "">("");
  const [headlineOverride, setHeadlineOverride] = useState<string>("");
  const [extraIds, setExtraIds] = useState<string[]>([]);

  const style = findStyleSpec(styleId) ?? PRO_STYLES[0];
  const activeBackdrop: Backdrop = (backdropOverride || style.backdrop) as Backdrop;
  const activeHeadline = headlineOverride || style.headlineTreatments[0] || "headline_none";

  useEffect(() => {
    const html = document.documentElement;
    const hadDark = html.classList.contains("dark");
    if (mode === "dark") html.classList.add("dark");
    else html.classList.remove("dark");
    return () => {
      if (hadDark) html.classList.add("dark");
      else html.classList.remove("dark");
    };
  }, [mode]);

  const themeConfig: ThemeConfig = useMemo(
    () => ({
      ...LEGACY_THEME,
      paletteId: style.paletteIds[0] ?? "mono-soft",
      radius: style.radius,
      buttonStyle: style.buttonStyle,
      typeStyle: style.typeStyle,
      animationStyle: "soft-fade",
      backdrop: activeBackdrop,
      surface: style.surface,
      styleId: style.id,
      fontPairing: style.fontPairing,
      headlineTreatment: activeHeadline,
      motionPreset: style.motionPreset,
    }),
    [style, activeBackdrop, activeHeadline]
  );

  const layoutConfig: LayoutConfig = useMemo(
    () => Object.fromEntries(SECTION_KEYS.map((k) => [k, `${k}_1`])) as LayoutConfig,
    []
  );

  const report = useMemo(
    () => checkPageCompatibility({ layoutConfig, themeConfig, primaryColor: color, extraComponentIds: extraIds }),
    [layoutConfig, themeConfig, color, extraIds]
  );

  const themeVars = useMemo(() => buildThemeVars(color, themeConfig), [color, themeConfig]);

  const proPreviewResolved = useMemo(() => {
    const plan: PagePlan = {
      layoutConfig: {
        navbar: "navbar_pro1",
        hero: "hero_pro1",
        features: "features_pro1",
        steps: "steps_pro1",
        mentor: "mentor_pro1",
        stats: "stats_pro1",
        testimonials: "testimonials_pro1",
        offer: "offer_pro1",
        faq: "faq_pro1",
        cta: "cta_pro1",
        footer: "footer_pro1",
      },
      contentConfig: {
        ...buildContent(() => 0),
        stats: {
          id: "pro-preview-stats",
          items: [
            { text: "4", label: "Core Modules" },
            { text: "2 hrs", label: "Live Walkthrough" },
            { text: "1:1", label: "Framework Workbook" },
            { text: "100%", label: "Beginner Accessible" },
          ],
        },
      },
      themeConfig,
      sectionOrder: [...LEGACY_SECTION_ORDER, "testimonials", "offer"],
    };
    return resolvePage({
      partner: {
        name: "Arjun Mehta",
        slug: "arjun",
        theme: { primaryColor: color },
        testimonials: [{ name: "Riya Verma", role: "Bengaluru", quote: "Clear framework with zero noise." }],
      },
      settings: DEFAULT_SETTINGS,
      isCustomPartner: true,
      plan,
      preview: false,
    });
  }, [color, themeConfig]);

  const toggleExtra = (id: string) =>
    setExtraIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  const slots = useMemo(() => {
    const map = new Map<string, typeof PRO_REGISTRY[number][]>();
    for (const item of PRO_REGISTRY) {
      const list = map.get(item.slot) ?? [];
      list.push(item);
      map.set(item.slot, list);
    }
    return Array.from(map.entries());
  }, []);

  return (
    <div className="min-h-screen bg-bg-alt text-ink">
      <div className="sticky top-0 z-50 border-b border-hairline bg-card/95 px-4 py-3 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-end gap-3">
          <div>
            <h1 className="text-sm font-bold">/dev/library</h1>
            <p className="text-[11px] text-mute">Pro component registry, styles, contrast & compatibility</p>
          </div>

          <label className="flex flex-col gap-1 text-[11px] font-semibold text-mute">
            Style
            <select
              value={styleId}
              onChange={(e) => {
                setStyleId(e.target.value);
                setBackdropOverride("");
                setHeadlineOverride("");
              }}
              className="rounded-lg border border-hairline bg-bg px-2 py-1.5 text-xs text-ink"
            >
              {PRO_STYLES.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.moods.join(", ")})
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1 text-[11px] font-semibold text-mute">
            Backdrop
            <select
              value={activeBackdrop}
              onChange={(e) => setBackdropOverride(e.target.value as Backdrop)}
              className="rounded-lg border border-hairline bg-bg px-2 py-1.5 text-xs text-ink"
            >
              {["graph-paper", "ruled-paper", "blueprint", "topographic", "dot-matrix", "dots", "grid", "aurora", "noise", "blobs"].map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1 text-[11px] font-semibold text-mute">
            Headline Treatment
            <select
              value={activeHeadline}
              onChange={(e) => setHeadlineOverride(e.target.value)}
              className="rounded-lg border border-hairline bg-bg px-2 py-1.5 text-xs text-ink"
            >
              {["headline_none", "headline_editorial", "headline_rotating", "headline_proximity", "headline_blueprint", "headline_seal", "headline_warp"].map((h) => (
                <option key={h} value={h}>
                  {h}
                </option>
              ))}
            </select>
          </label>

          <div className="flex flex-col gap-1 text-[11px] font-semibold text-mute">
            <span>Test Color</span>
            <div className="flex items-center gap-1.5">
              {TEST_COLORS.map((c) => (
                <button
                  key={c.value}
                  type="button"
                  onClick={() => setColor(c.value)}
                  className={`rounded-md border px-2 py-1 text-[11px] ${
                    color === c.value ? "border-accent font-bold text-ink" : "border-hairline text-mute"
                  }`}
                >
                  <span className="mr-1 inline-block size-2.5 rounded-full border border-hairline" style={{ background: c.value }} />
                  {c.label}
                </button>
              ))}
              <input
                type="color"
                aria-label="Custom color"
                value={color}
                onChange={(e) => setColor(e.target.value)}
                className="h-7 w-9 cursor-pointer rounded border border-hairline"
              />
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              data-testid="theme-toggle"
              onClick={() => setMode((m) => (m === "light" ? "dark" : "light"))}
              className="rounded-lg border border-hairline bg-bg px-3 py-1.5 text-xs font-semibold text-ink"
            >
              Theme: {mode}
            </button>
            <button
              type="button"
              data-testid="viewport-toggle"
              onClick={() => setViewport((v) => (v === "1440" ? "375" : "1440"))}
              className="rounded-lg border border-hairline bg-bg px-3 py-1.5 text-xs font-semibold text-ink"
            >
              Width: {viewport}px
            </button>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl space-y-8 px-4 py-8">
        {/* Compatibility Checker Banner */}
        <div
          role="status"
          className={`rounded-2xl border p-4 text-xs ${
            report.ok ? "border-up/30 bg-up/5 text-ink" : "border-down/30 bg-down/10 text-down"
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <strong>
              Compatibility Check: {report.ok ? "VALID COMBINATION" : `${report.issues.length} COMPATIBILITY WARNING(S)`}
            </strong>
            <span className="text-mute">
              Style: <code>{style.id}</code> · Font: <code>{style.fontPairing}</code> · Motion: <code>{style.motionPreset}</code>
            </span>
          </div>
          {!report.ok && (
            <ul className="mt-2 list-disc space-y-1 pl-4">
              {report.issues.map((iss, idx) => (
                <li key={idx}>
                  <code>{iss.code}</code>: {iss.message}
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Live Stage Preview Frame (375px or 1440px) */}
        <div className="overflow-x-auto pb-2">
          <div
            data-pro-theme="true"
            data-pro-style={style.id}
            data-btn={style.buttonStyle}
            data-type={style.typeStyle}
            data-surface={style.surface}
            style={{
              ...(themeVars as CSSProperties),
              width: viewport === "375" ? "375px" : "100%",
              maxWidth: "1440px",
            }}
            className="relative mx-auto min-h-[340px] overflow-hidden rounded-3xl border border-hairline bg-bg p-6 transition-all sm:p-10"
          >
            <PageBackdrop kind={activeBackdrop} fixed={false} />
            <div className="relative z-10 max-w-3xl space-y-4">
              <span className="inline-block rounded-full border border-hairline bg-card/80 px-3 py-1 text-xs font-semibold" style={{ color: "var(--accent-text)" }}>
                {style.name} · {activeBackdrop}
              </span>
              <HeroHeadline
                treatment={activeHeadline}
                headline="Learn Structured Market Execution Live"
                eyebrow={style.name}
              />
              <p className="text-sm text-mute sm:text-base">{style.summary}</p>
              <div className="flex flex-wrap gap-3 pt-2">
                <button type="button" className="rt-btn min-h-[44px] px-5 py-2.5 text-sm">
                  Reserve Free Seat
                </button>
                <div className="rounded-xl border border-hairline bg-card px-4 py-2.5 text-xs text-ink">
                  Card Surface: <strong>{style.surface}</strong>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Group 2: Hero Visuals Showcase */}
        <section className="space-y-4">
          <h2 className="text-base font-bold">Hero Visuals (Group 2)</h2>
          <div
            data-pro-theme="true"
            data-surface={style.surface}
            style={themeVars as CSSProperties}
            className="grid grid-cols-1 gap-6 rounded-3xl border border-hairline bg-bg p-6 lg:grid-cols-2"
          >
            <ModuleCardDeck />
            <div className="space-y-4">
              <WorkshopTicketPass brandName="Sample Academy" mentorName="Arjun Mehta" />
              <AsciiMonogramAccent label="OSA" />
            </div>
            <div className="lg:col-span-2">
              <SessionFlowCanvas brandName="Sample Academy" />
            </div>
            <div className="lg:col-span-2">
              <OrbitCardRing />
            </div>
            <div className="lg:col-span-2">
              <ScrollExpandFrame title="How Live Chart Reviews Work" subtitle="Scroll-linked frame expansion with static mobile fallback" mentorName="Arjun Mehta" />
            </div>
          </div>
        </section>

        {/* Group 3: Proof & Trust */}
        <section className="space-y-4">
          <h2 className="text-base font-bold">Proof &amp; Trust (Group 3)</h2>
          <div
            data-pro-theme="true"
            data-surface={style.surface}
            style={themeVars as CSSProperties}
            className="grid grid-cols-1 gap-6 rounded-3xl border border-hairline bg-bg p-6 md:grid-cols-2"
          >
            <div className="space-y-4 rounded-2xl border border-hairline bg-card p-5">
              <p className="text-sm text-ink">&ldquo;Clear framework with zero noise. Every concept was backed by live chart examples.&rdquo;</p>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <TestimonialReactions />
                <HelpfulToggle />
              </div>
            </div>
            <DeliverablesStack />
          </div>
        </section>

        {/* Group 4: Learning Widgets & Ambient */}
        <section className="space-y-4">
          <h2 className="text-base font-bold">Learning Widgets &amp; Ambient (Group 4)</h2>
          <div
            data-pro-theme="true"
            data-surface={style.surface}
            style={themeVars as CSSProperties}
            className="grid grid-cols-1 gap-6 rounded-3xl border border-hairline bg-bg p-6 lg:grid-cols-2"
          >
            <SyllabusCoverageMeter />
            <SkillMixChart />
            <CourseCompareSwap />
            <OutcomeChecklistDeck />
            <DisciplineCurveCard />
            <ElasticTopicPills />
            <FlashcardReviewDeck />
            <BeforeAfterFrameworkReveal />
            <SessionAgendaTimeline />
            <div className="space-y-4 lg:col-span-2">
              <MentorStickerBoard />
              <WorkflowToolsMarquee />
            </div>
            <div className="space-y-4">
              <KeywordCascade />
              <CurvedOutcomeMarquee />
            </div>
          </div>
        </section>

        {/* Group 5: Full Pro Section Variants Preview */}
        <section className="space-y-4">
          <h2 className="text-base font-bold">Pro Section Variants Preview (Group 5)</h2>
          <div
            data-pro-theme="true"
            data-pro-style={style.id}
            data-btn={style.buttonStyle}
            data-type={style.typeStyle}
            data-surface={style.surface}
            style={{
              ...(themeVars as CSSProperties),
              width: viewport === "375" ? "375px" : "100%",
              maxWidth: "1440px",
            }}
            className="relative mx-auto overflow-hidden rounded-3xl border border-hairline bg-bg"
          >
            <PageBackdrop kind={activeBackdrop} fixed={false} />
            <div className="relative z-10">
              {proPreviewResolved.order.map((sec) => (
                <RenderSection
                  key={sec}
                  name={sec}
                  variantId={`${sec}_pro1`}
                  content={proPreviewResolved.content[sec]}
                  ctx={proPreviewResolved.ctx}
                />
              ))}
            </div>
          </div>
        </section>

        {/* Registry Inventory + Interactive Conflict Tester */}
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-bold">Registry Entries ({PRO_REGISTRY.length})</h2>
            <p className="text-xs text-mute">Toggle extra components to test compatibility & conflict rules live.</p>
          </div>
          {slots.map(([slot, items]) => (
            <section key={slot} className="space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-mute">{slot}</h3>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
                {items.map((item) => {
                  const selected = extraIds.includes(item.id);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => toggleExtra(item.id)}
                      className={`flex flex-col justify-between rounded-2xl border p-4 text-left transition ${
                        selected ? "border-accent bg-accent/5" : "border-hairline bg-card hover:border-hairline-strong"
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <code className="text-xs font-bold text-ink">{item.id}</code>
                          <span className="rounded-full bg-bg-alt px-2 py-0.5 text-[10px] font-semibold text-mute">
                            {item.costTier} · {item.attentionLevel}
                          </span>
                        </div>
                        <div className="mt-1 text-sm font-semibold text-ink">{item.name}</div>
                        <p className="mt-1 text-xs text-mute">{item.inspiredBy}</p>
                      </div>
                      <div className="mt-3 flex flex-wrap gap-1 text-[10px] text-mute">
                        <span>moods: {item.moods.join(", ")}</span>
                        <span>· mobile: {item.mobileBehavior}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
