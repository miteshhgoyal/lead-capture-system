/** What a partner's public page shows. Pure: used by validation, the model and the forms. */
/** `themeConfig.templateId` of the generated club page (see page-builder/club.ts). */
export const CLUB_TEMPLATE_ID = "club";

export const PAGE_STYLES = ["full", "minimal"] as const;
export type PageStyle = (typeof PAGE_STYLES)[number];

export const PAGE_STYLE_OPTIONS: readonly { value: PageStyle; label: string; hint: string }[] = [
  { value: "full", label: "Full page", hint: "Every section: services, the room, fit, reviews and manifesto" },
  { value: "minimal", label: "Minimal lead page", hint: "Hero with the sign-up form, then a few cards" },
];
