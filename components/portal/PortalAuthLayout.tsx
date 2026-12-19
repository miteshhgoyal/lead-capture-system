import type { ReactNode } from "react";

/** Sign-in screen for the admin + partner portals: one clean card on the light blue canvas. */
export function PortalAuthLayout({
  children,
}: {
  eyebrow?: string;
  headline?: string;
  highlight?: string;
  typed?: string[];
  points?: string[];
  children: ReactNode;
}) {
  return (
    <div className="portal-theme flex min-h-screen items-center justify-center bg-stone-canvas px-4 py-12 font-sans text-ink-black">
      <div className="w-full max-w-sm rounded-xl border border-stone-border bg-pure-white p-8 shadow-seline-xl">{children}</div>
    </div>
  );
}
