import type { Metadata } from "next";
import Link from "next/link";
import { ForcedColorMode } from "@/components/landing/ForcedColorMode";
import { SiteFooter } from "@/components/site/SiteFooter";
import { SITE_TYPE } from "@/components/site/fonts";
import { SiteHeader } from "@/components/site/SiteHeader";

export const metadata: Metadata = { title: "Page not found", robots: { index: false } };

export default function NotFound() {
  return (
    <div className={`${SITE_TYPE} flex min-h-dvh flex-col night text-pure-white`}>
      <ForcedColorMode mode="light" />
      <SiteHeader />
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col items-start justify-center px-5 py-24 sm:px-8">
        <h1 className="max-w-3xl font-display text-[clamp(2.6rem,7vw,5rem)] font-medium leading-[1] tracking-[-.045em]">This link leads <span className="hand text-mint">nowhere.</span></h1>
        <p className="mt-6 max-w-lg text-lg leading-relaxed text-stone-muted">The page may have moved, or the address has a typo. Partner links look like freecourselink.com/name.</p>
        <Link href="/" className="mt-9 inline-flex min-h-13 items-center rounded-full btn-mint px-7 font-semibold focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-pure-white">Go to the home page</Link>
      </main>
      <SiteFooter />
    </div>
  );
}
