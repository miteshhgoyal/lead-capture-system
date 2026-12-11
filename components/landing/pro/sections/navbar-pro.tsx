"use client";

import { useState } from "react";
import { ArrowRight, Menu, X } from "lucide-react";
import { ThemeToggle } from "../../ThemeToggle";
import { NavLinks } from "../../sections/navbar";
import type { SectionProps } from "../../sections/types";
import { BrandLogo, CtaButton, scrollToForm } from "../../sections/ui";
import { ScrollRulerProgress } from "../widgets/ScrollRulerProgress";

type NavProps = SectionProps<"navbar">;

/** Architectural frosted top bar with mono nav links, ScrollRulerProgress & accessible >=44px mobile controls. */
export function NavbarPro1({ content, ctx }: NavProps) {
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-hairline bg-bg/85 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-4 px-4 sm:h-16 sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-3">
          <BrandLogo ctx={ctx} className="h-8" />
        </div>
        <nav aria-label="Sections" className="pro-mono hidden items-center gap-6 text-[11px] font-medium uppercase tracking-[0.11em] text-mute md:flex">
          <NavLinks ctx={ctx} className="transition-colors hover:text-ink" />
        </nav>
        <div className="flex shrink-0 items-center gap-2">
          <ThemeToggle />
          <CtaButton className="hidden min-h-[40px] px-4 py-2 text-xs sm:inline-flex">
            {content.ctaLabel} <ArrowRight className="size-3.5" aria-hidden="true" />
          </CtaButton>
          <button
            type="button"
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-hairline text-ink md:hidden"
            aria-expanded={open}
            aria-label={open ? "Close navigation menu" : "Open navigation menu"}
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <X className="size-5" aria-hidden="true" /> : <Menu className="size-5" aria-hidden="true" />}
          </button>
        </div>
      </div>

      {open ? (
        <div className="border-t border-hairline bg-card px-4 py-3 md:hidden">
          <nav aria-label="Mobile sections" className="flex flex-col gap-1">
            <NavLinks ctx={ctx} onNavigate={() => setOpen(false)} className="flex min-h-[44px] items-center rounded-xl px-3 text-sm font-medium text-ink hover:bg-bg-alt" />
          </nav>
          <CtaButton
            className="mt-2 min-h-[44px] w-full text-sm"
            onClick={() => {
              setOpen(false);
              scrollToForm();
            }}
          >
            {content.ctaLabel}
          </CtaButton>
        </div>
      ) : null}

      <ScrollRulerProgress />
    </header>
  );
}

/** Floating compact pill navbar matched to bold/playful/cinematic styles with accessible mobile drawer. */
export function NavbarPro2({ content, ctx }: NavProps) {
  const [open, setOpen] = useState(false);

  return (
    <div className="sticky top-0 z-40 px-3 pt-3 sm:px-6">
      <header className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 rounded-full border border-hairline-strong bg-card/88 px-4 shadow-md backdrop-blur-md">
        <div className="flex min-w-0 items-center">
          <BrandLogo ctx={ctx} className="h-8" />
        </div>
        <nav aria-label="Sections" className="pro-mono hidden items-center gap-5 text-[11px] font-semibold uppercase tracking-[0.1em] text-mute md:flex">
          <NavLinks ctx={ctx} className="transition-colors hover:text-ink" />
        </nav>
        <div className="flex shrink-0 items-center gap-2">
          <ThemeToggle />
          <CtaButton className="hidden min-h-[40px] rounded-full px-4 py-1.5 text-xs sm:inline-flex">
            {content.ctaLabel}
          </CtaButton>
          <button
            type="button"
            className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-full border border-hairline text-ink md:hidden"
            aria-expanded={open}
            aria-label={open ? "Close navigation menu" : "Open navigation menu"}
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <X className="size-4" aria-hidden="true" /> : <Menu className="size-4" aria-hidden="true" />}
          </button>
        </div>
      </header>

      {open ? (
        <div className="mx-auto mt-2 max-w-6xl rounded-2xl border border-hairline-strong bg-card p-3 shadow-lg md:hidden">
          <nav aria-label="Mobile sections" className="flex flex-col gap-1">
            <NavLinks ctx={ctx} onNavigate={() => setOpen(false)} className="flex min-h-[44px] items-center rounded-xl px-3 text-sm font-medium text-ink hover:bg-bg-alt" />
          </nav>
          <CtaButton
            className="mt-2 min-h-[44px] w-full rounded-full text-sm"
            onClick={() => {
              setOpen(false);
              scrollToForm();
            }}
          >
            {content.ctaLabel}
          </CtaButton>
        </div>
      ) : null}
    </div>
  );
}
