"use client";

/**
 * Expressive navbars. Each shares one menu engine: the overlay is portalled to the page root (so it keeps
 * the brand colour, fonts and dark mode, and is not trapped by the bar's blur), GSAP plays it open and
 * reverses it shut, and Escape, focus and scroll lock are handled in one place.
 */

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { createPortal } from "react-dom";
import { gsap } from "gsap";
import { ArrowUpRight, Grip, Menu, Plus, X } from "lucide-react";
import { ThemeToggle } from "../../ThemeToggle";
import { NavLinks } from "../../sections/navbar";
import type { SectionProps } from "../../sections/types";
import { BrandLogo, CtaButton, scrollToForm } from "../../sections/ui";

type Nav = SectionProps<"navbar">;
type Build = (tl: gsap.core.Timeline, q: (selector: string) => HTMLElement[]) => void;

const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function useOverlay(build: Build) {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [host, setHost] = useState<Element | null>(null);
  const anchor = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const timeline = useRef<gsap.core.Timeline | null>(null);
  const buildRef = useRef(build);

  useEffect(() => {
    buildRef.current = build;
  });

  const show = () => {
    setHost(anchor.current?.closest("[data-anim]") ?? document.body);
    setMounted(true);
    setOpen(true);
    timeline.current?.timeScale(1).play();
  };

  const close = useCallback((after?: () => void) => {
    setOpen(false);
    anchor.current?.focus({ preventScroll: true });
    const done = () => {
      setMounted(false);
      after?.();
    };
    const tl = timeline.current;
    if (!tl || reducedMotion()) return done();
    tl.eventCallback("onReverseComplete", done).timeScale(1.7).reverse();
  }, []);

  useLayoutEffect(() => {
    const el = panel.current;
    if (!mounted || !el) return;
    const ctx = gsap.context(() => {
      const tl = gsap.timeline();
      buildRef.current(tl, gsap.utils.selector(el) as (s: string) => HTMLElement[]);
      if (reducedMotion()) tl.progress(1);
      timeline.current = tl;
    }, el);
    return () => {
      timeline.current = null;
      ctx.revert();
    };
  }, [mounted]);

  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const focusables = () => Array.from(panel.current?.querySelectorAll<HTMLElement>("a[href],button:not([disabled])") ?? []);
    const first = window.setTimeout(() => focusables()[0]?.focus({ preventScroll: true }), 30);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") return close();
      if (e.key !== "Tab") return;
      const list = focusables();
      const edge = e.shiftKey ? list[0] : list[list.length - 1];
      if (list.length && (document.activeElement === edge || !panel.current?.contains(document.activeElement))) {
        e.preventDefault();
        list[e.shiftKey ? list.length - 1 : 0].focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      window.clearTimeout(first);
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [open, close]);

  /** In-page links: close first (which releases the scroll lock), then travel. */
  const go = (id: string) => (e: React.MouseEvent) => {
    e.preventDefault();
    close(() => document.getElementById(id)?.scrollIntoView({ behavior: "smooth" }));
  };
  const reserve = () => close(scrollToForm);

  const menu = { open, mounted, host, close, toggle: () => (open ? close() : show()), go, reserve };
  return [menu, anchor, panel] as const;
}

type Overlay = ReturnType<typeof useOverlay>[0];

function Portal({ menu, panelRef, label, className, children }: { menu: Overlay; panelRef: RefObject<HTMLDivElement | null>; label: string; className: string; children: ReactNode }) {
  if (!menu.mounted || !menu.host) return null;
  return createPortal(
    <div ref={panelRef} role="dialog" aria-modal="true" aria-label={label} data-gsap-skip className={className}>
      {children}
    </div>,
    menu.host
  );
}

function Toggle({ menu, anchorRef, className = "", children }: { menu: Overlay; anchorRef: RefObject<HTMLButtonElement | null>; className?: string; children: ReactNode }) {
  return (
    <button
      ref={anchorRef}
      type="button"
      onClick={menu.toggle}
      aria-expanded={menu.open}
      aria-label={menu.open ? "Close navigation menu" : "Open navigation menu"}
      className={`inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center gap-2 text-ink ${className}`}
    >
      {children}
    </button>
  );
}

function CloseButton({ menu, className = "" }: { menu: Overlay; className?: string }) {
  return (
    <button type="button" onClick={() => menu.close()} aria-label="Close navigation menu" className={`inline-flex size-11 cursor-pointer items-center justify-center rounded-full border border-hairline-strong bg-card text-ink ${className}`}>
      <X className="size-5" aria-hidden="true" />
    </button>
  );
}

/* ── 6. Bubbles ────────────────────────────────────────────────────────────── */

const TILTS = [-6, 5, -3, 6, -5, 3];

export function NavbarPro6({ content, ctx }: Nav) {
  const [menu, anchorRef, panelRef] = useOverlay((tl, q) => {
    tl.from(q("[data-veil]"), { opacity: 0, duration: 0.25 })
      .from(q("[data-pill]"), { scale: 0, duration: 0.5, ease: "back.out(1.6)", stagger: 0.08 }, 0.05)
      .from(q("[data-word]"), { y: 22, opacity: 0, duration: 0.4, ease: "power3.out", stagger: 0.08 }, 0.18);
  });
  const bubble = "pointer-events-auto rounded-full border border-hairline bg-card/95 shadow-lg backdrop-blur-md";

  return (
    <div className="pointer-events-none sticky top-0 z-40 px-3 pt-3 sm:px-6">
      <header className="mx-auto flex max-w-7xl items-center justify-between gap-3">
        <div className={`${bubble} flex h-12 min-w-0 items-center px-5`}>
          <BrandLogo ctx={ctx} className="h-7" />
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <div className={`${bubble} flex size-12 items-center justify-center`}>
            <ThemeToggle />
          </div>
          <CtaButton className="pointer-events-auto hidden min-h-12 rounded-full px-6 text-xs shadow-lg sm:inline-flex">{content.ctaLabel}</CtaButton>
          <Toggle menu={menu} anchorRef={anchorRef} className={`${bubble} size-12`}>
            <Menu className="size-5" aria-hidden="true" />
          </Toggle>
        </div>
      </header>

      <Portal menu={menu} panelRef={panelRef} label="Menu" className="fixed inset-0 z-50 overflow-y-auto">
        <div data-veil className="fixed inset-0 bg-bg/90 backdrop-blur-xl" onClick={() => menu.close()} />
        <div className="relative flex min-h-full flex-col px-4 py-3 sm:px-6">
          <CloseButton menu={menu} className="self-end" />
          <nav aria-label="Sections" className="m-auto flex w-full max-w-4xl flex-col gap-3 py-8 sm:flex-row sm:flex-wrap sm:justify-center sm:gap-4">
            {ctx.navLinks.map((l, i) => (
              <a
                key={l.id}
                data-pill
                href={`#${l.id}`}
                onClick={menu.go(l.id)}
                style={{ "--tilt": `${TILTS[i % TILTS.length]}deg` } as React.CSSProperties}
                className="nav-bubble block rounded-full border border-hairline bg-card px-8 py-5 text-center text-2xl font-medium text-ink shadow-lg sm:px-12 sm:py-8 sm:text-3xl"
              >
                <span data-word className="inline-block">{l.label}</span>
              </a>
            ))}
          </nav>
          <div className="flex justify-center pb-4">
            <CtaButton className="min-h-12 w-full rounded-full px-8 text-sm sm:w-auto" onClick={menu.reserve}>{content.ctaLabel}</CtaButton>
          </div>
        </div>
      </Portal>
    </div>
  );
}

/* ── 7. Staggered side panel ───────────────────────────────────────────────── */

export function NavbarPro7({ content, ctx }: Nav) {
  const [menu, anchorRef, panelRef] = useOverlay((tl, q) => {
    tl.from(q("[data-veil]"), { opacity: 0, duration: 0.3 })
      .from(q("[data-layer]"), { xPercent: 100, duration: 0.5, ease: "power4.out", stagger: 0.07 }, 0)
      .from(q("[data-line]"), { yPercent: 130, rotate: 8, duration: 0.8, ease: "power4.out", stagger: 0.07 }, 0.3)
      .from(q("[data-fade]"), { y: 18, opacity: 0, duration: 0.4, stagger: 0.06 }, 0.5);
  });

  return (
    <header className="sticky top-0 z-40 border-b border-hairline bg-bg/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <BrandLogo ctx={ctx} className="h-8" />
        <div className="flex shrink-0 items-center gap-2">
          <ThemeToggle />
          <CtaButton className="hidden min-h-[40px] px-4 py-2 text-xs sm:inline-flex">{content.ctaLabel}</CtaButton>
          <Toggle menu={menu} anchorRef={anchorRef} className="px-2 text-sm font-semibold">
            <span className="hidden h-[1.25em] overflow-hidden leading-[1.25em] sm:block" aria-hidden="true">
              <span className={`block transition-transform duration-500 ${menu.open ? "-translate-y-1/2" : ""}`}>
                <span className="block">Menu</span>
                <span className="block">Close</span>
              </span>
            </span>
            <Plus className={`size-5 transition-transform duration-500 ${menu.open ? "rotate-[225deg]" : ""}`} aria-hidden="true" />
          </Toggle>
        </div>
      </div>

      <Portal menu={menu} panelRef={panelRef} label="Menu" className="fixed inset-0 z-50 overflow-hidden">
        <div data-veil className="absolute inset-0 bg-black/40" onClick={() => menu.close()} />
        <div data-layer className="absolute inset-y-0 right-0 w-full bg-accent/40 sm:w-[30rem]" />
        <div data-layer className="absolute inset-y-0 right-0 w-full bg-accent sm:w-[30rem]" />
        <div data-layer className="absolute inset-y-0 right-0 flex w-full flex-col overflow-y-auto bg-card px-6 py-3 sm:w-[30rem] sm:px-10">
          <CloseButton menu={menu} className="shrink-0 self-end" />
          <nav aria-label="Sections" className="mt-8 flex flex-col">
            {ctx.navLinks.map((l, i) => (
              <a key={l.id} href={`#${l.id}`} onClick={menu.go(l.id)} className="group flex items-baseline gap-4 overflow-hidden border-b border-hairline py-3">
                <span className="w-7 shrink-0 text-xs font-medium tabular-nums text-mute" data-fade>{String(i + 1).padStart(2, "0")}</span>
                <span data-line className="rt-h inline-block origin-bottom-left pb-1 text-3xl font-semibold text-ink transition-colors group-hover:text-accent sm:text-4xl">{l.label}</span>
              </a>
            ))}
          </nav>
          <div data-fade className="mt-auto pb-4 pt-8">
            <CtaButton className="min-h-12 w-full text-sm" onClick={menu.reserve}>{content.ctaLabel}</CtaButton>
          </div>
        </div>
      </Portal>
    </header>
  );
}

/* ── 8. Flowing rows ───────────────────────────────────────────────────────── */

/** Slide the brand band in from (or out to) whichever edge of the row the pointer crossed. */
function flow(row: HTMLElement, clientY: number, entering: boolean) {
  const band = row.querySelector<HTMLElement>("[data-band]");
  if (!band) return;
  const r = row.getBoundingClientRect();
  const edge = clientY < r.top + r.height / 2 ? -101 : 101;
  if (entering) gsap.fromTo(band, { yPercent: edge }, { yPercent: 0, duration: 0.5, ease: "expo.out", overwrite: true });
  else gsap.to(band, { yPercent: edge, duration: 0.45, ease: "expo.out", overwrite: true });
}

export function NavbarPro8({ content, ctx }: Nav) {
  const [menu, anchorRef, panelRef] = useOverlay((tl, q) => {
    tl.from(q("[data-sheet]"), { clipPath: "inset(0% 0% 100% 0%)", duration: 0.6, ease: "power4.inOut" })
      .from(q("[data-line]"), { yPercent: 110, duration: 0.7, ease: "power4.out", stagger: 0.07 }, 0.3)
      .from(q("[data-rule]"), { scaleX: 0, transformOrigin: "0 50%", duration: 0.8, ease: "power3.out", stagger: 0.07 }, 0.3);
  });

  return (
    <header className="sticky top-0 z-40 border-b border-hairline bg-bg/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <BrandLogo ctx={ctx} className="h-8" />
        <div className="flex shrink-0 items-center gap-2">
          <ThemeToggle />
          <CtaButton className="hidden min-h-[40px] px-4 py-2 text-xs sm:inline-flex">{content.ctaLabel}</CtaButton>
          <Toggle menu={menu} anchorRef={anchorRef} className="rounded-xl border border-hairline">
            <Menu className="size-5" aria-hidden="true" />
          </Toggle>
        </div>
      </div>

      <Portal menu={menu} panelRef={panelRef} label="Menu" className="fixed inset-0 z-50">
        <div data-sheet className="flex h-full flex-col bg-bg">
          <div className="flex shrink-0 items-center justify-between px-4 py-3 sm:px-8">
            <BrandLogo ctx={ctx} className="h-8" />
            <CloseButton menu={menu} />
          </div>
          <nav aria-label="Sections" className="flex min-h-0 flex-1 flex-col overflow-y-auto">
            {ctx.navLinks.map((l) => (
              <a
                key={l.id}
                href={`#${l.id}`}
                onClick={menu.go(l.id)}
                onPointerEnter={(e) => e.pointerType !== "touch" && flow(e.currentTarget, e.clientY, true)}
                onPointerLeave={(e) => e.pointerType !== "touch" && flow(e.currentTarget, e.clientY, false)}
                onFocus={(e) => e.currentTarget.matches(":focus-visible") && flow(e.currentTarget, 0, true)}
                onBlur={(e) => flow(e.currentTarget, 0, false)}
                className="relative flex min-h-[72px] flex-1 items-center justify-center overflow-hidden"
              >
                <span data-rule aria-hidden="true" className="absolute inset-x-0 top-0 h-px bg-hairline-strong" />
                <span className="block overflow-hidden px-4 pb-1">
                  <span data-line className="rt-h block pb-1 text-center text-3xl font-semibold text-ink sm:text-5xl">{l.label}</span>
                </span>
                <span data-band aria-hidden="true" className="absolute inset-0 flex -translate-y-[101%] items-center overflow-hidden bg-accent text-accent-ink">
                  <span className="nav-flow flex w-max items-center">
                    {Array.from({ length: 12 }, (_, i) => (
                      <span key={i} className="flex items-center gap-8 whitespace-nowrap pr-8 text-3xl font-medium sm:text-5xl">
                        {l.label}
                        <ArrowUpRight className="size-7 sm:size-10" aria-hidden="true" />
                      </span>
                    ))}
                  </span>
                </span>
              </a>
            ))}
          </nav>
          <div className="shrink-0 border-t border-hairline p-4 text-center">
            <CtaButton className="min-h-12 w-full px-8 text-sm sm:w-auto" onClick={menu.reserve}>{content.ctaLabel}</CtaButton>
          </div>
        </div>
      </Portal>
    </header>
  );
}

/* ── 9. Gliding highlight (desktop) + bottom sheet (phone) ─────────────────── */

export function NavbarPro9({ content, ctx }: Nav) {
  const glow = useRef<HTMLSpanElement>(null);
  const [menu, anchorRef, panelRef] = useOverlay((tl, q) => {
    tl.from(q("[data-veil]"), { opacity: 0, duration: 0.25 })
      .from(q("[data-sheet]"), { yPercent: 100, duration: 0.5, ease: "power4.out" }, 0)
      .from(q("[data-item]"), { y: 24, opacity: 0, duration: 0.4, ease: "power3.out", stagger: 0.05 }, 0.18);
  });
  const moveGlow = (el: HTMLElement) => {
    if (glow.current) gsap.to(glow.current, { x: el.offsetLeft, width: el.offsetWidth, opacity: 1, duration: 0.45, ease: "power3.out", overwrite: true });
  };
  const hideGlow = () => {
    if (glow.current) gsap.to(glow.current, { opacity: 0, duration: 0.25, overwrite: "auto" });
  };

  return (
    <div className="sticky top-0 z-40 px-3 pt-3 sm:px-6">
      <header className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 rounded-full border border-hairline bg-card/90 pl-5 pr-2 shadow-md backdrop-blur-md">
        <BrandLogo ctx={ctx} className="h-7" />
        <nav
          aria-label="Sections"
          className="relative hidden items-center lg:flex"
          onPointerOver={(e) => {
            const a = (e.target as HTMLElement).closest("a");
            if (a) moveGlow(a);
          }}
          onFocus={(e) => moveGlow(e.target as HTMLElement)}
          onPointerLeave={hideGlow}
          onBlur={hideGlow}
        >
          <span ref={glow} aria-hidden="true" className="absolute left-0 top-0 h-full rounded-full bg-accent/10 opacity-0" />
          <NavLinks ctx={ctx} className="relative whitespace-nowrap rounded-full px-4 py-2 text-[13px] font-medium text-ink" />
        </nav>
        <div className="flex shrink-0 items-center gap-1">
          <ThemeToggle />
          <CtaButton className="hidden min-h-[40px] rounded-full px-5 py-1.5 text-xs sm:inline-flex">{content.ctaLabel}</CtaButton>
          <Toggle menu={menu} anchorRef={anchorRef} className="rounded-full lg:hidden">
            <Menu className="size-5" aria-hidden="true" />
          </Toggle>
        </div>
      </header>

      <Portal menu={menu} panelRef={panelRef} label="Menu" className="fixed inset-0 z-50 flex flex-col justify-end">
        <div data-veil className="absolute inset-0 bg-black/50" onClick={() => menu.close()} />
        <div data-sheet className="relative max-h-[85vh] overflow-y-auto rounded-t-3xl border-t border-hairline bg-card px-4 pb-6 pt-3">
          <div className="flex items-center justify-between">
            <span aria-hidden="true" className="h-1 w-10 rounded-full bg-hairline-strong" />
            <CloseButton menu={menu} />
          </div>
          <nav aria-label="Sections" className="mt-2 grid grid-cols-2 gap-2">
            {ctx.navLinks.map((l) => (
              <a key={l.id} data-item href={`#${l.id}`} onClick={menu.go(l.id)} className="flex min-h-16 items-center justify-between gap-2 rounded-2xl border border-hairline bg-bg px-4 text-sm font-medium text-ink">
                {l.label}
                <ArrowUpRight className="size-4 shrink-0 text-accent" aria-hidden="true" />
              </a>
            ))}
          </nav>
          <div data-item>
            <CtaButton className="mt-3 min-h-12 w-full rounded-full text-sm" onClick={menu.reserve}>{content.ctaLabel}</CtaButton>
          </div>
        </div>
      </Portal>
    </div>
  );
}

/* ── 10. Island that opens into tiles ──────────────────────────────────────── */

export function NavbarPro10({ content, ctx }: Nav) {
  const [menu, anchorRef, panelRef] = useOverlay((tl, q) => {
    tl.from(q("[data-veil]"), { opacity: 0, duration: 0.25 })
      .from(q("[data-island]"), { clipPath: "inset(0% 32% 88% 32% round 40px)", duration: 0.6, ease: "expo.out" }, 0)
      .from(q("[data-item]"), { scale: 0.85, y: 14, opacity: 0, duration: 0.4, ease: "back.out(1.7)", stagger: 0.05 }, 0.2);
  });

  return (
    <div className="sticky top-0 z-40 px-3 pt-3">
      <header className="mx-auto flex h-13 w-full max-w-md items-center justify-between gap-3 rounded-full border border-hairline-strong bg-card/95 py-1 pl-5 pr-1 shadow-lg backdrop-blur-md">
        <BrandLogo ctx={ctx} className="h-7" />
        <div className="flex shrink-0 items-center gap-1">
          <ThemeToggle />
          <Toggle menu={menu} anchorRef={anchorRef} className="rounded-full bg-accent/10 px-4 text-xs font-semibold">
            <Grip className="size-4" aria-hidden="true" />
            <span aria-hidden="true">Menu</span>
          </Toggle>
        </div>
      </header>

      <Portal menu={menu} panelRef={panelRef} label="Menu" className="fixed inset-0 z-50 overflow-y-auto p-3">
        <div data-veil className="fixed inset-0 bg-black/45 backdrop-blur-sm" onClick={() => menu.close()} />
        <div data-island className="relative mx-auto w-full max-w-2xl rounded-[2rem] border border-hairline bg-card p-4 shadow-2xl sm:p-6">
          <div className="flex items-center justify-between pl-2">
            <BrandLogo ctx={ctx} className="h-7" />
            <CloseButton menu={menu} />
          </div>
          <nav aria-label="Sections" className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
            {ctx.navLinks.map((l, i) => (
              <a key={l.id} data-item href={`#${l.id}`} onClick={menu.go(l.id)} className="group flex min-h-28 flex-col justify-between gap-4 rounded-2xl border border-hairline bg-bg p-4 transition-colors hover:border-accent hover:bg-accent/10">
                <span className="text-xs font-medium tabular-nums text-mute">{String(i + 1).padStart(2, "0")}</span>
                <span className="rt-h text-lg font-semibold text-ink">{l.label}</span>
              </a>
            ))}
          </nav>
          <div data-item>
            <CtaButton className="mt-3 min-h-12 w-full rounded-2xl text-sm" onClick={menu.reserve}>{content.ctaLabel}</CtaButton>
          </div>
        </div>
      </Portal>
    </div>
  );
}

/* ── 11. Bar that condenses on scroll, circular reveal menu ────────────────── */

export function NavbarPro11({ content, ctx }: Nav) {
  const [compact, setCompact] = useState(false);
  const [menu, anchorRef, panelRef] = useOverlay((tl, q) => {
    tl.from(q("[data-sheet]"), { clipPath: "circle(0% at calc(100% - 38px) 38px)", duration: 0.7, ease: "power3.inOut" })
      .from(q("[data-line]"), { x: -36, opacity: 0, duration: 0.5, ease: "power3.out", stagger: 0.07 }, 0.3);
  });

  useEffect(() => {
    const onScroll = () => setCompact(window.scrollY > 60);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <div className="sticky top-0 z-40">
      <header
        className={`mx-auto flex items-center justify-between gap-4 border backdrop-blur-md transition-all duration-500 ${
          compact
            ? "mt-2 h-14 w-[calc(100%-1.5rem)] max-w-4xl rounded-full border-hairline-strong bg-card/92 pl-5 pr-2 shadow-lg"
            : "h-16 w-full max-w-full rounded-none border-transparent border-b-hairline bg-bg/80 px-4 sm:px-8"
        }`}
      >
        <BrandLogo ctx={ctx} className="h-8" />
        <nav aria-label="Sections" className={`hidden items-center gap-5 text-[13px] font-medium text-mute ${compact ? "" : "lg:flex"}`}>
          <NavLinks ctx={ctx} className="whitespace-nowrap transition-colors hover:text-ink" />
        </nav>
        <div className="flex shrink-0 items-center gap-2">
          <ThemeToggle />
          <CtaButton className="hidden min-h-[40px] rounded-full px-5 py-2 text-xs sm:inline-flex">{content.ctaLabel}</CtaButton>
          <Toggle menu={menu} anchorRef={anchorRef} className={`rounded-full border border-hairline ${compact ? "" : "lg:hidden"}`}>
            <Menu className="size-5" aria-hidden="true" />
          </Toggle>
        </div>
      </header>

      <Portal menu={menu} panelRef={panelRef} label="Menu" className="fixed inset-0 z-50">
        <div data-sheet className="flex h-full flex-col overflow-y-auto bg-accent px-6 py-4 text-accent-ink sm:px-12">
          <button type="button" onClick={() => menu.close()} aria-label="Close navigation menu" className="inline-flex size-11 shrink-0 cursor-pointer items-center justify-center self-end rounded-full border border-current">
            <X className="size-5" aria-hidden="true" />
          </button>
          <nav aria-label="Sections" className="my-auto flex flex-col gap-2 py-8">
            {ctx.navLinks.map((l) => (
              <a key={l.id} data-line href={`#${l.id}`} onClick={menu.go(l.id)} className="rt-h group flex items-center gap-4 py-1 text-4xl font-semibold sm:text-6xl">
                {l.label}
                <ArrowUpRight className="size-8 opacity-0 transition-all group-hover:translate-x-2 group-hover:opacity-100" aria-hidden="true" />
              </a>
            ))}
          </nav>
          <button type="button" data-line onClick={menu.reserve} className="min-h-12 w-full shrink-0 cursor-pointer rounded-full border border-current px-8 text-sm font-semibold sm:w-auto sm:self-start">
            {content.ctaLabel}
          </button>
        </div>
      </Portal>
    </div>
  );
}
