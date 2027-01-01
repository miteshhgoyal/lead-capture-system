import type { ReactNode } from "react";
import { ForcedColorMode } from "@/components/landing/ForcedColorMode";
import { SiteFooter } from "@/components/site/SiteFooter";
import { SITE_TYPE } from "@/components/site/fonts";
import { SiteHeader } from "@/components/site/SiteHeader";
import { InfoNav } from "./InfoNav";

/** Shell of the public info pages (about, contact, rules, legal): site header and footer, a title band and a menu of the other pages. */
export function LegalPage({ title, intro, updated, children }: { title: string; intro?: string; updated?: string; children: ReactNode }) {
  return (
    <div className={`${SITE_TYPE} flex min-h-dvh flex-col bg-pure-white text-ink-black`}>
      <ForcedColorMode mode="light" />
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-full focus:bg-pure-white focus:px-5 focus:py-3">Skip to content</a>
      <SiteHeader />
      <div className="night relative text-pure-white">
        <div aria-hidden="true" className="grid-floor absolute inset-0" />
        <div className="relative mx-auto max-w-6xl px-5 py-16 sm:px-8 lg:py-20">
          <h1 className="max-w-4xl text-balance font-display text-[clamp(2.4rem,6vw,4.2rem)] font-medium leading-[1.02] tracking-[-.04em]">{title}</h1>
          {intro && <p className="mt-5 max-w-2xl text-lg leading-relaxed text-stone-muted">{intro}</p>}
          {updated && <p className="mt-5 text-sm text-stone-muted">Last updated: {updated}</p>}
        </div>
      </div>
      <div className="mx-auto grid w-full max-w-6xl flex-1 grid-cols-[minmax(0,1fr)] gap-10 px-5 py-12 sm:px-8 lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-16 lg:py-16">
        <InfoNav />
        <main id="main" className="max-w-[44rem] space-y-5 text-[17px] leading-[1.75] text-warm-gray [&_a]:font-medium [&_a]:text-blue-signal [&_a]:underline [&_a]:underline-offset-4 [&_code]:break-all [&_h2]:scroll-mt-24 [&_h2]:pt-7 [&_h2]:font-display [&_h2]:text-[1.75rem] [&_h2]:font-normal [&_h2]:leading-tight [&_h2]:text-ink-black [&_h2:first-child]:pt-0 [&_li]:ml-5 [&_li]:list-disc [&_li]:pl-1 [&_li]:marker:text-blue-signal [&_strong]:font-semibold [&_strong]:text-ink-black [&_ul]:space-y-2.5">{children}</main>
      </div>
      <SiteFooter />
    </div>
  );
}
