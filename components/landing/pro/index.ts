/**
 * Barrel export of every education-adapted interactive component inspired by samples.txt.
 * Each component is dynamically wired into Pro section variants (`components/landing/pro/sections/*`),
 * `HeroHeadline`, and `PageBackdrop`, and selected dynamically via `generateProPartnerPage`.
 */

// 1-6: Headlines (TechText, RotatingText, VariableProximity, CircularText, WarpText, Editorial)
export { BlueprintHeadlineFrame } from "./headlines/BlueprintHeadlineFrame";
export { EditorialSerifHeadline } from "./headlines/EditorialSerifHeadline";
export { HeroHeadline } from "./headlines/HeroHeadline";
export { ProximityWeightHeadline } from "./headlines/ProximityWeightHeadline";
export { RotatingClassSeal } from "./headlines/RotatingClassSeal";
export { RotatingOutcomeWord } from "./headlines/RotatingOutcomeWord";
export { WarpHeadline } from "./headlines/WarpHeadline";

// 7-11: Hero Visuals & Showcases (CardSwap, Carousel, ScrollExpand, WorkshopTicketPass, ASCIIText)
export { AsciiMonogramAccent } from "./visuals/AsciiMonogramAccent";
export { ModuleCardDeck } from "./visuals/ModuleCardDeck";
export { OrbitCardRing } from "./visuals/OrbitCardRing";
export { ScrollExpandFrame } from "./visuals/ScrollExpandFrame";
export { SessionFlowCanvas } from "./visuals/SessionFlowCanvas";
export { WorkshopTicketPass } from "./visuals/WorkshopTicketPass";

// 12-15: Proof & Trust (EmojiReactions, Like, ToastStack, Stickers)
export { DeliverablesStack } from "./proof/DeliverablesStack";
export { HelpfulToggle } from "./proof/HelpfulToggle";
export { MentorStickerBoard } from "./proof/MentorStickerBoard";
export { TestimonialReactions } from "./proof/TestimonialReactions";

// 16-28: Learning Widgets & Ambient (ContextMeter, StackedBars, AssetSwap, TodoTower, ElasticBalance, CurvedLoop+TextLoop, FallingText, RulerProgress, ElasticPills, Flashcards, BeforeAfter, Timeline, WorkflowMarquee)
export { BeforeAfterFrameworkReveal } from "./widgets/BeforeAfterFrameworkReveal";
export { CourseCompareSwap } from "./widgets/CourseCompareSwap";
export { CurvedOutcomeMarquee } from "./widgets/CurvedOutcomeMarquee";
export { DisciplineCurveCard } from "./widgets/DisciplineCurveCard";
export { ElasticTopicPills } from "./widgets/ElasticTopicPills";
export { FlashcardReviewDeck } from "./widgets/FlashcardReviewDeck";
export { KeywordCascade } from "./widgets/KeywordCascade";
export { OutcomeChecklistDeck } from "./widgets/OutcomeChecklistDeck";
export { ScrollRulerProgress } from "./widgets/ScrollRulerProgress";
export { SessionAgendaTimeline } from "./widgets/SessionAgendaTimeline";
export { SkillMixChart } from "./widgets/SkillMixChart";
export { SyllabusCoverageMeter } from "./widgets/SyllabusCoverageMeter";
export { WorkflowToolsMarquee } from "./widgets/WorkflowToolsMarquee";

// Shared primitive & controls
export { RollingDigits } from "./primitives/RollingDigits";
export { SectionControlsPanel } from "./SectionControlsPanel";
