"use client";

import { useMemo, useState, type CSSProperties } from "react";
import { useRouter } from "next/navigation";
import { Lock, RotateCcw, Shuffle, Sparkles, Unlock, Undo2 } from "lucide-react";
import { DEFAULT_SETTINGS } from "@/lib/defaults";
import { buildContent, LEGACY_SECTION_ORDER } from "@/lib/page-builder/generate";
import { describeVariant, getAvailableVariantsForSection, pickNextSectionVariant, type PartnerLayoutState } from "@/lib/page-builder/section-ops";
import { PRO_STYLES } from "@/lib/page-builder/styles";
import { buildThemeVars, LEGACY_THEME } from "@/lib/page-builder/theme";
import {
  ALL_SECTION_KEYS,
  SECTION_KEYS,
  type ContentConfig,
  type LayoutConfig,
  type PartnerTestimonial,
  type SectionHistoryMap,
  type SectionKey,
  type ThemeConfig,
} from "@/lib/page-builder/types";
import { findImageHero, type HeroMedia } from "@/lib/page-builder/image-heroes";
import { resolvePage } from "../page-context";
import { ImageHeroControls } from "./ImageHeroControls";
import { LayoutPreviewDrawer, ShufflePreview, type LayoutDraft } from "./LayoutPreviewDrawer";

interface Props {
  mode: "partner" | "admin";
  partnerId?: string;
  partnerName: string;
  partnerSlug: string;
  partnerTagline?: string;
  partnerBio?: string;
  heroMedia?: HeroMedia | null;
  primaryColor: string;
  testimonials?: PartnerTestimonial[];
  contentConfig?: ContentConfig | null;
  sectionOrder?: SectionKey[] | null;
  layoutConfig?: LayoutConfig | null;
  themeConfig?: ThemeConfig | null;
  originalLayoutConfig?: Partial<LayoutConfig> | null;
  sectionHistory?: SectionHistoryMap | null;
  lockedSections?: SectionKey[] | null;
  onUpdated?: (next: {
    layoutConfig?: LayoutConfig;
    themeConfig?: ThemeConfig;
    sectionHistory?: SectionHistoryMap;
    lockedSections?: SectionKey[];
  }) => void;
}

const DEFAULT_LAYOUT: LayoutConfig = Object.fromEntries(SECTION_KEYS.map((k) => [k, `${k}_1`])) as LayoutConfig;

const SECTION_TITLE: Record<SectionKey, string> = {
  topics: "Topic Strip",
  audience: "Who It Is For",
  outcomes: "Outcomes",
  compare: "Before and After",
  agenda: "Agenda",
  navbar: "Navigation Bar",
  hero: "Hero & Form",
  features: "What You'll Learn",
  steps: "How It Works",
  mentor: "Mentor Bio",
  stats: "Curriculum Highlights",
  testimonials: "Testimonials",
  offer: "Free Pass Offer",
  faq: "FAQ",
  cta: "Final Call to Action",
  footer: "Footer",
};

const draftTitle = (draft: Trial) =>
  draft.kind === "style"
    ? `Page style: ${PRO_STYLES.find((s) => s.id === draft.styleId)?.name ?? draft.styleId}`
    : `${SECTION_TITLE[draft.section]}: ${describeVariant(draft.variantId, draft.section).label}`;

/** Changes tried so far; the last one is on screen. */
type Trial = Exclude<LayoutDraft, { kind: "page" }>;

export function SectionControlsPanel(props: Props) {
  const router = useRouter();
  const [layoutConfig, setLayoutConfig] = useState<LayoutConfig>(props.layoutConfig ?? DEFAULT_LAYOUT);
  const [themeConfig, setThemeConfig] = useState<ThemeConfig>(props.themeConfig ?? LEGACY_THEME);
  const [originalLayoutConfig, setOriginalLayoutConfig] = useState<Partial<LayoutConfig>>(
    props.originalLayoutConfig ?? props.layoutConfig ?? DEFAULT_LAYOUT
  );
  const [sectionHistory, setSectionHistory] = useState<SectionHistoryMap>(props.sectionHistory ?? {});
  const [lockedSections, setLockedSections] = useState<SectionKey[]>(props.lockedSections ?? []);

  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<{ kind: "info" | "error"; text: string } | null>(null);
  const [trials, setTrials] = useState<Trial[]>([]);
  const [publishError, setPublishError] = useState<string | null>(null);
  const [shuffling, setShuffling] = useState(false);
  const draft = trials[trials.length - 1];

  const shuffleEndpoint =
    props.mode === "partner"
      ? "/api/partner/page/section-shuffle"
      : `/api/admin/partners/${props.partnerId}/section-shuffle`;
  const chooseEndpoint =
    props.mode === "partner"
      ? "/api/partner/page/section-choose"
      : `/api/admin/partners/${props.partnerId}/section-choose`;
  const state: PartnerLayoutState = useMemo(
    () => ({
      layoutConfig,
      themeConfig,
      originalLayoutConfig,
      sectionHistory,
      lockedSections,
      primaryColor: props.primaryColor,
    }),
    [layoutConfig, themeConfig, originalLayoutConfig, sectionHistory, lockedSections, props.primaryColor]
  );

  const orderedSections = useMemo(() => {
    const order = props.sectionOrder && props.sectionOrder.length > 0 ? props.sectionOrder : LEGACY_SECTION_ORDER;
    return order.filter((k) => (ALL_SECTION_KEYS as readonly string[]).includes(k));
  }, [props.sectionOrder]);

  /** Hero copy and context for the image hero preview, resolved exactly like the public page. */
  const heroResolved = useMemo(
    () =>
      resolvePage({
        partner: {
          name: props.partnerName,
          slug: props.partnerSlug,
          tagline: props.partnerTagline,
          mentorBio: props.partnerBio,
          theme: { primaryColor: props.primaryColor },
        },
        settings: DEFAULT_SETTINGS,
        isCustomPartner: true,
        plan: {
          layoutConfig: { ...layoutConfig, hero: "hero_img1" },
          contentConfig: props.contentConfig ?? buildContent(() => 0),
          themeConfig,
          sectionOrder: orderedSections,
        },
        preview: true,
      }),
    [layoutConfig, props.contentConfig, themeConfig, orderedSections, props.partnerName, props.partnerSlug, props.partnerTagline, props.partnerBio, props.primaryColor]
  );

  const themeVars = useMemo(() => buildThemeVars(props.primaryColor, themeConfig), [props.primaryColor, themeConfig]);

  const applyServerUpdate = (data: {
    layoutConfig?: LayoutConfig;
    themeConfig?: ThemeConfig;
    sectionHistory?: SectionHistoryMap;
    lockedSections?: SectionKey[];
  }) => {
    if (data.layoutConfig) setLayoutConfig(data.layoutConfig);
    if (data.themeConfig) setThemeConfig(data.themeConfig);
    if (data.sectionHistory) setSectionHistory(data.sectionHistory);
    if (data.lockedSections) setLockedSections(data.lockedSections);
    props.onUpdated?.(data);
    router.refresh();
  };

  const startPreview = (trial: Trial) => {
    setStatusMsg(null);
    setPublishError(null);
    setTrials([trial]);
  };
  const closePreview = () => {
    setTrials([]);
    setPublishError(null);
  };

  /** Draws a layout for one section, skipping the ones already tried in this preview. */
  const shuffleSection = (section: SectionKey, tried: Trial[] = []) => {
    const exclude = tried.flatMap((t) => (t.kind === "section" ? [t.variantId] : []));
    const next = pickNextSectionVariant(state, section, { exclude });
    setPublishError(null);
    if (next.ok) {
      setStatusMsg(null);
      setTrials([...tried, { kind: "section", section, variantId: next.variant.id }]);
    } else if (tried.length) {
      setPublishError("You have seen every layout that fits this style.");
    } else {
      setStatusMsg({ kind: "info", text: next.message });
    }
  };

  const handlePublish = async () => {
    if (!draft) return;
    setBusyKey("publish");
    setPublishError(null);
    try {
      const res = await fetch(chooseEndpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(draft.kind === "style" ? { styleId: draft.styleId } : { section: draft.section, variantId: draft.variantId }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        layoutConfig?: LayoutConfig;
        themeConfig?: ThemeConfig;
        sectionHistory?: SectionHistoryMap;
      };
      if (!res.ok || !data.ok) {
        setPublishError(data.error ?? "Could not publish this change.");
        return;
      }
      if (draft.kind === "style" && data.layoutConfig) setOriginalLayoutConfig(data.layoutConfig);
      applyServerUpdate(data);
      closePreview();
      setStatusMsg({ kind: "info", text: `Published: ${draftTitle(draft)}.` });
    } catch {
      setPublishError("Network error. Nothing was published.");
    } finally {
      setBusyKey(null);
    }
  };

  const handleUndo = async (section: SectionKey) => {
    setBusyKey(`undo:${section}`);
    setStatusMsg(null);
    try {
      const res = await fetch(shuffleEndpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ section, action: "undo" }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        layoutConfig?: LayoutConfig;
        sectionHistory?: SectionHistoryMap;
      };
      if (res.ok && data.ok) {
        applyServerUpdate({ layoutConfig: data.layoutConfig, sectionHistory: data.sectionHistory });
        setStatusMsg({ kind: "info", text: `Undid last change on ${SECTION_TITLE[section]}.` });
      } else {
        setStatusMsg({ kind: "error", text: data.error ?? "Nothing to undo." });
      }
    } finally {
      setBusyKey(null);
    }
  };

  const handleReset = async (section: SectionKey) => {
    setBusyKey(`reset:${section}`);
    setStatusMsg(null);
    try {
      const res = await fetch(shuffleEndpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ section, action: "reset" }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        layoutConfig?: LayoutConfig;
        sectionHistory?: SectionHistoryMap;
      };
      if (res.ok && data.ok) {
        applyServerUpdate({ layoutConfig: data.layoutConfig, sectionHistory: data.sectionHistory });
        setStatusMsg({ kind: "info", text: `Reset ${SECTION_TITLE[section]} to its original variant.` });
      } else {
        setStatusMsg({ kind: "error", text: data.error ?? "Could not reset section." });
      }
    } finally {
      setBusyKey(null);
    }
  };

  const handleToggleLock = async (section: SectionKey) => {
    const isLocked = lockedSections.includes(section);
    setBusyKey(`lock:${section}`);
    try {
      const res = await fetch(shuffleEndpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ section, action: isLocked ? "unlock" : "lock" }),
      });
      const data = (await res.json()) as { ok?: boolean; lockedSections?: SectionKey[] };
      if (res.ok && data.ok && data.lockedSections) {
        applyServerUpdate({ lockedSections: data.lockedSections });
      }
    } finally {
      setBusyKey(null);
    }
  };

  return (
    <div className="space-y-6 rounded-xl border border-hairline bg-card p-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-hairline pb-4">
        <div>
          <h3 className="text-base font-semibold text-ink">Page Style &amp; Section Layout Controls</h3>
          <p className="text-xs text-mute">
            Pick or shuffle any layout and see it on the real page first. Nothing changes for visitors until you press Publish.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShuffling(true)}
          disabled={busyKey !== null}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-hairline bg-bg px-3.5 py-2 text-xs font-semibold text-ink transition hover:border-accent"
        >
          <Sparkles className="size-4 text-accent" aria-hidden="true" />
          Shuffle unlocked page
        </button>
      </div>

      {statusMsg && (
        <div
          role="status"
          className={`rounded-lg border px-3.5 py-2.5 text-xs ${
            statusMsg.kind === "error"
              ? "border-down/30 bg-down/10 text-down"
              : "border-accent/30 bg-accent/10 text-ink"
          }`}
        >
          {statusMsg.text}
        </div>
      )}

      {props.mode === "admin" && props.partnerId && (
        <ImageHeroControls
          partnerId={props.partnerId}
          currentHeroId={layoutConfig.hero}
          heroMedia={props.heroMedia ?? null}
          content={heroResolved.content.hero}
          ctx={heroResolved.ctx}
          themeProps={{
            "data-pro-theme": themeConfig.styleId ? "true" : undefined,
            "data-pro-style": themeConfig.styleId || undefined,
            "data-surface-mode": themeConfig.styleId ? themeConfig.mode : undefined,
            "data-btn": themeConfig.buttonStyle,
            "data-type": themeConfig.typeStyle,
            style: themeVars as CSSProperties,
          }}
          onSaved={(data) => applyServerUpdate(data)}
        />
      )}

      {/* Curated Style Picker */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-mute">Curated Styles</span>
          <span className="text-xs text-mute">
            Active: <strong className="text-ink">{themeConfig.styleId ?? "Legacy"}</strong>
          </span>
        </div>
        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {PRO_STYLES.map((s) => {
            const active = themeConfig.styleId === s.id;
            return (
              <button
                key={s.id}
                type="button"
                disabled={busyKey !== null}
                onClick={() => startPreview({ kind: "style", styleId: s.id })}
                className={`min-h-[44px] rounded-xl border p-3 text-left transition ${
                  active ? "border-accent bg-accent/5 ring-1 ring-accent/40" : "border-hairline bg-bg hover:border-hairline-strong"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-ink">{s.name}</span>
                  {active && <span className="rounded bg-accent px-1.5 py-0.5 text-[10px] font-semibold text-accent-ink">Active</span>}
                </div>
                <p className="mt-1 line-clamp-2 text-[11px] text-mute">{s.summary}</p>
                <div className="mt-2 flex flex-wrap gap-1 text-[10px] text-faint">
                  <span>{s.fontPairing}</span>
                  <span>·</span>
                  <span>{s.backdrop}</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {draft && (
        <LayoutPreviewDrawer
          title={draftTitle(draft)}
          description={draft.kind === "section" ? describeVariant(draft.variantId, draft.section).description : PRO_STYLES.find((s) => s.id === draft.styleId)?.summary ?? ""}
          draft={draft}
          partnerId={props.mode === "admin" ? props.partnerId : undefined}
          busy={busyKey === "publish"}
          error={publishError}
          onPublish={handlePublish}
          onClose={closePreview}
          onNext={draft.kind === "section" ? () => shuffleSection(draft.section, trials) : undefined}
          onBack={trials.length > 1 ? () => setTrials((t) => t.slice(0, -1)) : undefined}
        />
      )}
      {shuffling && (
        <ShufflePreview
          partnerId={props.mode === "admin" ? props.partnerId : undefined}
          name={props.mode === "admin" ? props.partnerName : undefined}
          onClose={() => setShuffling(false)}
          onPublished={(data) => {
            setShuffling(false);
            if (data.layoutConfig) setOriginalLayoutConfig(data.layoutConfig);
            applyServerUpdate({ layoutConfig: data.layoutConfig, themeConfig: data.themeConfig, sectionHistory: {} });
            setStatusMsg({ kind: "info", text: "Published the new page. Locked sections were kept." });
          }}
        />
      )}

      {/* Per-Section Controls */}
      <div className="space-y-2.5">
        <span className="block text-xs font-semibold uppercase tracking-wider text-mute">Section Variants</span>
        <div className="divide-y divide-hairline rounded-xl border border-hairline bg-bg">
          {orderedSections.map((section) => {
            const currentId = layoutConfig[section] ?? `${section}_1`;
            const currentMeta = describeVariant(currentId, section);
            const available = getAvailableVariantsForSection(section, state);
            const history = sectionHistory[section] ?? [];
            const isLocked = lockedSections.includes(section);
            const origId = originalLayoutConfig[section] ?? `${section}_1`;
            const canReset = currentId !== origId;

            return (
              <div key={section} className="flex flex-col gap-3 p-3.5 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-ink">{SECTION_TITLE[section]}</span>
                    <span className="rounded bg-card px-2 py-0.5 font-mono text-[11px] text-mute border border-hairline">
                      {currentMeta.label} ({currentId})
                    </span>
                    {isLocked && (
                      <span className="rounded bg-accent/15 px-2 py-0.5 text-[10px] font-semibold text-accent">
                        Locked
                      </span>
                    )}
                  </div>
                  {available.length <= 1 ? (
                    <p className="text-[11px] text-mute">No other compatible variant is available for this style.</p>
                  ) : history.length > 0 ? (
                    <p className="text-[11px] text-faint">
                      Recent: {history.slice(-3).join(" → ")}
                    </p>
                  ) : null}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <select
                    aria-label={`Choose variant for ${SECTION_TITLE[section]}`}
                    value={currentId}
                    disabled={available.length <= 1 || busyKey !== null}
                    onChange={(e) => startPreview({ kind: "section", section, variantId: e.target.value })}
                    className="min-h-[44px] rounded-lg border border-hairline bg-card px-2.5 py-1.5 text-xs text-ink"
                  >
                    {section === "hero" && findImageHero(currentId) && (
                      <option value={currentId}>{currentMeta.label} (image hero)</option>
                    )}
                    {[
                      { title: "Interactive", options: available.filter((opt) => opt.interactive) },
                      { title: "Classic", options: available.filter((opt) => !opt.interactive) },
                    ].map((group) =>
                      group.options.length > 0 ? (
                        <optgroup key={group.title} label={group.title}>
                          {group.options.map((opt) => (
                            <option key={opt.id} value={opt.id}>
                              {opt.label} ({opt.id})
                            </option>
                          ))}
                        </optgroup>
                      ) : null
                    )}
                  </select>

                  <button
                    type="button"
                    disabled={available.length <= 1 || busyKey !== null}
                    onClick={() => shuffleSection(section)}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-hairline bg-card px-3 py-1.5 text-xs font-semibold text-ink transition hover:border-accent disabled:opacity-40"
                  >
                    <Shuffle className="size-3.5" aria-hidden="true" />
                    Shuffle
                  </button>

                  {history.length > 0 && (
                    <button
                      type="button"
                      disabled={busyKey !== null}
                      onClick={() => handleUndo(section)}
                      aria-label={`Undo ${SECTION_TITLE[section]}`}
                      className="inline-flex min-h-[44px] items-center gap-1 rounded-lg border border-hairline bg-card px-2.5 py-1.5 text-xs text-ink hover:border-accent"
                    >
                      <Undo2 className="size-3.5" aria-hidden="true" />
                      Undo
                    </button>
                  )}

                  {canReset && (
                    <button
                      type="button"
                      disabled={busyKey !== null}
                      onClick={() => handleReset(section)}
                      aria-label={`Reset ${SECTION_TITLE[section]} to original`}
                      className="inline-flex min-h-[44px] items-center gap-1 rounded-lg border border-hairline bg-card px-2.5 py-1.5 text-xs text-mute hover:text-ink"
                    >
                      <RotateCcw className="size-3.5" aria-hidden="true" />
                      Reset
                    </button>
                  )}

                  <button
                    type="button"
                    disabled={busyKey !== null}
                    onClick={() => handleToggleLock(section)}
                    aria-label={isLocked ? `Unlock ${SECTION_TITLE[section]}` : `Lock ${SECTION_TITLE[section]}`}
                    className="inline-flex min-h-[44px] items-center gap-1 rounded-lg border border-hairline bg-card px-2.5 py-1.5 text-xs text-mute hover:text-ink"
                  >
                    {isLocked ? <Lock className="size-3.5 text-accent" aria-hidden="true" /> : <Unlock className="size-3.5" aria-hidden="true" />}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
