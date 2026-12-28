/** Light or dark for a partner's public page. "auto" follows the visitor's device. Pure. */
export const COLOR_MODES = ["light", "dark", "auto"] as const;
export type ColorMode = (typeof COLOR_MODES)[number];

export const COLOR_MODE_OPTIONS: readonly { value: ColorMode; label: string; hint: string }[] = [
  { value: "light", label: "Light mode", hint: "Your page opens light" },
  { value: "dark", label: "Dark mode", hint: "Your page opens dark" },
  { value: "auto", label: "No preference", hint: "Follows each visitor's device" },
];
