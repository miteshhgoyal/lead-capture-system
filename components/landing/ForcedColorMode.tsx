"use client";

import { useLayoutEffect } from "react";
import { THEME_BOOT_SCRIPT } from "@/components/theme-mode";

const apply = (dark: boolean) => document.documentElement.classList.toggle("dark", dark);

/**
 * Opens the page in the partner's light or dark choice. The visitor's own saved choice is not overwritten,
 * and their theme button still works.
 */
export function ForcedColorMode({ mode }: { mode: "light" | "dark" }) {
  useLayoutEffect(() => {
    apply(mode === "dark");
    // Leaving for another page: back to the visitor's own theme.
    return () => new Function(THEME_BOOT_SCRIPT)();
  }, [mode]);

  // Runs while the HTML is parsed, so there is no flash (node_modules/next/dist/docs: preventing-flash-before-hydration).
  return (
    <script
      type={typeof window === "undefined" ? "text/javascript" : "text/plain"}
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: `document.documentElement.classList.toggle("dark",${mode === "dark"})` }}
    />
  );
}
