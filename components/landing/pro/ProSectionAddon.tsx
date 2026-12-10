"use client";

import type { SectionContentMap, SectionKey } from "@/lib/page-builder/types";
import type { PageContext } from "../sections/types";
import { DeliverablesStack } from "./proof/DeliverablesStack";
import { HelpfulToggle } from "./proof/HelpfulToggle";
import { MentorStickerBoard } from "./proof/MentorStickerBoard";
import { TestimonialReactions } from "./proof/TestimonialReactions";
import { AsciiMonogramAccent } from "./visuals/AsciiMonogramAccent";
import { ModuleCardDeck } from "./visuals/ModuleCardDeck";
import { OrbitCardRing } from "./visuals/OrbitCardRing";
import { ScrollExpandFrame } from "./visuals/ScrollExpandFrame";
import { WorkshopTicketPass } from "./visuals/WorkshopTicketPass";
import { BeforeAfterFrameworkReveal } from "./widgets/BeforeAfterFrameworkReveal";
import { CourseCompareSwap } from "./widgets/CourseCompareSwap";
import { CurvedOutcomeMarquee } from "./widgets/CurvedOutcomeMarquee";
import { DisciplineCurveCard } from "./widgets/DisciplineCurveCard";
import { ElasticTopicPills } from "./widgets/ElasticTopicPills";
import { FlashcardReviewDeck } from "./widgets/FlashcardReviewDeck";
import { KeywordCascade } from "./widgets/KeywordCascade";
import { OutcomeChecklistDeck } from "./widgets/OutcomeChecklistDeck";
import { ScrollRulerProgress } from "./widgets/ScrollRulerProgress";
import { SessionAgendaTimeline } from "./widgets/SessionAgendaTimeline";
import { SkillMixChart } from "./widgets/SkillMixChart";
import { SyllabusCoverageMeter } from "./widgets/SyllabusCoverageMeter";
import { WorkflowToolsMarquee } from "./widgets/WorkflowToolsMarquee";
import { RotatingClassSeal } from "./headlines/RotatingClassSeal";

/**
 * Dynamically renders an interactive samples.txt component inside any shuffled section layout,
 * populated from real partner content and context (zero legacy impact when `proWidgets` is unset).
 */
export function ProSectionAddon<K extends SectionKey>({
  section,
  widgetId,
  content,
  ctx,
}: {
  section: K;
  widgetId: string;
  content: SectionContentMap[K];
  ctx: PageContext;
}) {
  const wrap = (node: React.ReactNode) => (
    <div className="mx-auto max-w-7xl px-4 pb-10 sm:px-6 lg:px-8">{node}</div>
  );

  if (section === "navbar" && widgetId === "ambient_scroll-ruler") {
    return <ScrollRulerProgress />;
  }

  if (section === "hero") {
    const c = content as SectionContentMap["hero"];
    switch (widgetId) {
      case "visual_module-deck":
        return wrap(
          <ModuleCardDeck
            cards={c.highlights.map((h, i) => ({
              id: `hm-${i}`,
              tag: `PILLAR 0${i + 1}`,
              title: h.title,
              summary: h.body,
            }))}
          />
        );
      case "visual_orbit-ring":
        return wrap(
          <OrbitCardRing
            items={c.highlights.map((h, i) => ({
              id: `ho-${i}`,
              label: `0${i + 1} · FOCUS`,
              title: h.title,
              detail: h.body,
            }))}
          />
        );
      case "visual_scroll-expand":
        return wrap(
          <ScrollExpandFrame
            title={`Inside ${ctx.brandName}'s Live Class`}
            subtitle={c.subheadline}
            mentorName={ctx.mentorName}
            videoUrl={ctx.introVideoUrl}
          />
        );
      case "visual_ticket-pass":
        return wrap(
          <WorkshopTicketPass
            brandName={ctx.brandName}
            mentorName={ctx.mentorName}
            highlights={c.highlights.map((h) => h.title)}
          />
        );
      case "proof_sticker-board":
        return wrap(<MentorStickerBoard />);
      default:
        return null;
    }
  }

  if (section === "features") {
    const c = content as SectionContentMap["features"];
    switch (widgetId) {
      case "widget_syllabus-meter":
        return wrap(
          <SyllabusCoverageMeter
            slices={c.items.map((it, idx) => ({
              id: `fs-${idx}`,
              name: it.title,
              percent: [35, 30, 20, 15][idx] ?? 25,
              summary: it.body,
            }))}
          />
        );
      case "widget_skill-mix":
        return wrap(<SkillMixChart />);
      case "widget_elastic-pills":
        return wrap(<ElasticTopicPills />);
      case "ambient_keyword-cascade": {
        const words = c.items.flatMap((i) => i.title.split(/\s+/).filter((w) => w.length > 3)).slice(0, 8);
        return wrap(<KeywordCascade words={words.length >= 4 ? words : undefined} />);
      }
      default:
        return null;
    }
  }

  if (section === "steps") {
    const c = content as SectionContentMap["steps"];
    switch (widgetId) {
      case "widget_outcome-checklist":
        return wrap(<OutcomeChecklistDeck items={c.items.map((i) => i.title)} />);
      case "widget_session-agenda":
        return wrap(<SessionAgendaTimeline />);
      default:
        return null;
    }
  }

  if (section === "mentor") {
    const c = content as SectionContentMap["mentor"];
    switch (widgetId) {
      case "visual_scroll-expand":
        return wrap(
          <ScrollExpandFrame
            title={`Learn Live With ${ctx.mentorName}`}
            subtitle={c.title}
            mentorName={ctx.mentorName}
            videoUrl={ctx.introVideoUrl}
          />
        );
      case "visual_ascii-monogram":
        return wrap(<AsciiMonogramAccent label={ctx.brandName} subtitle={c.badge} />);
      default:
        return null;
    }
  }

  if (section === "stats" && widgetId === "widget_discipline-curve") {
    return wrap(<DisciplineCurveCard />);
  }

  if (section === "testimonials") {
    switch (widgetId) {
      case "proof_reactions":
        return wrap(
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-xl,0.75rem)] border border-hairline bg-card/80 px-4 py-3">
            <span className="text-xs font-medium text-mute">How helpful did past session notes look?</span>
            <TestimonialReactions />
          </div>
        );
      case "proof_helpful":
        return wrap(
          <div className="flex justify-center">
            <HelpfulToggle label="Helpful reflections" activeLabel="Marked helpful ✓" />
          </div>
        );
      default:
        return null;
    }
  }

  if (section === "offer") {
    const c = content as SectionContentMap["offer"];
    switch (widgetId) {
      case "widget_course-compare":
        return wrap(<CourseCompareSwap />);
      case "widget_before-after":
        return wrap(<BeforeAfterFrameworkReveal afterPoints={c.items.slice(0, 3)} />);
      case "proof_deliverables-stack":
        return wrap(<DeliverablesStack />);
      default:
        return null;
    }
  }

  if (section === "faq") {
    switch (widgetId) {
      case "widget_flashcards":
        return wrap(<FlashcardReviewDeck />);
      case "proof_helpful":
        return wrap(
          <div className="flex justify-center">
            <HelpfulToggle label="Clear & transparent answers" activeLabel="Confirmed clear ✓" />
          </div>
        );
      default:
        return null;
    }
  }

  if (section === "cta") {
    switch (widgetId) {
      case "headline_seal":
        return wrap(
          <div className="flex justify-center">
            <RotatingClassSeal size={96} centerLabel="FREE" />
          </div>
        );
      case "ambient_tools-marquee":
        return wrap(<WorkflowToolsMarquee />);
      default:
        return null;
    }
  }

  if (section === "footer") {
    switch (widgetId) {
      case "ambient_curved-marquee":
        return (
          <div className="mx-auto max-w-7xl px-4 pb-6 sm:px-6 lg:px-8">
            <CurvedOutcomeMarquee />
          </div>
        );
      case "ambient_tools-marquee":
        return (
          <div className="mx-auto max-w-7xl px-4 pb-6 sm:px-6 lg:px-8">
            <WorkflowToolsMarquee />
          </div>
        );
      default:
        return null;
    }
  }

  return null;
}
