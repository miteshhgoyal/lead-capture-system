"use client";

import { useEffect } from "react";

/**
 * Scroll motion, added after the page is usable. GSAP loads when the browser is idle, and not at all for visitors who ask
 * for reduced motion. Everything is visible without it: only things still below the screen are hidden, then revealed.
 */
export function Motion() {
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let dead = false;
    let undo = () => {};
    // Measuring the page cancels a smooth scroll that is still running, so a link to a section (/#earnings) would stop
    // half way. It is finished after the measuring, unless the visitor has started to scroll.
    let moved = false;
    const mine = () => { moved = true; };
    const INPUTS = ["wheel", "touchmove", "pointerdown", "keydown"];
    INPUTS.forEach((n) => addEventListener(n, mine, { once: true, passive: true }));
    const settle = () => {
      const el = location.hash.length > 1 && document.getElementById(location.hash.slice(1));
      if (!el) return;
      // The browser still adds the rest of its own scroll for a few frames, so the place is held until that is over.
      const until = performance.now() + 500;
      const hold = () => {
        if (dead || moved) return;
        el.scrollIntoView({ behavior: "instant" });
        if (performance.now() < until) requestAnimationFrame(hold);
      };
      hold();
    };
    const start = async () => {
      const [{ gsap }, { ScrollTrigger }] = await Promise.all([import("gsap"), import("gsap/ScrollTrigger")]);
      if (dead) return;
      gsap.registerPlugin(ScrollTrigger);
      const mm = gsap.matchMedia(document.querySelector<HTMLElement>("[data-partner-landing]")!);
      const below = (el: Element) => el.getBoundingClientRect().top > innerHeight;
      mm.add({ all: "(min-width: 1px)", wide: "(min-width: 1024px)", motion: "(prefers-reduced-motion: no-preference)" }, (c) => {
        const { wide, motion } = c.conditions!;
        if (!motion) return;
        const pick = (s: string) => gsap.utils.toArray<HTMLElement>(s).filter(below);
        for (const el of pick("[data-reveal]")) gsap.from(el, { y: wide ? 36 : 18, autoAlpha: 0, duration: 0.8, ease: "power3.out", scrollTrigger: { trigger: el, start: "top 88%", once: true } });
        for (const el of pick("[data-stagger]")) gsap.from(el.children, { y: wide ? 28 : 14, autoAlpha: 0, duration: 0.6, ease: "power3.out", stagger: 0.07, scrollTrigger: { trigger: el, start: "top 86%", once: true } });
        for (const el of pick("[data-bars]")) gsap.from(el.querySelectorAll("[data-bar]"), { scaleY: 0, duration: 0.9, ease: "power3.out", stagger: 0.1, scrollTrigger: { trigger: el, start: "top 80%", once: true } });
        for (const el of pick("[data-draw]")) gsap.fromTo(el, { strokeDasharray: 1, strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 1.2, ease: "power2.inOut", clearProps: "strokeDasharray,strokeDashoffset", scrollTrigger: { trigger: el, start: "top 85%", once: true } });
        for (const el of pick("[data-count]")) {
          const to = Number(el.dataset.count), n = { v: 0 }, text = el.textContent;
          gsap.to(n, { v: to, duration: 1, ease: "power2.out", onUpdate: () => { el.textContent = String(Math.round(n.v)); }, onComplete: () => { el.textContent = text; }, scrollTrigger: { trigger: el, start: "top 88%", once: true } });
        }
        for (const el of gsap.utils.toArray<HTMLElement>("[data-strike]")) gsap.fromTo(el, { scaleX: 0 }, { scaleX: 1, ease: "none", scrollTrigger: { trigger: el, start: "top 72%", end: "top 48%", scrub: 0.4 } });
        for (const el of gsap.utils.toArray<HTMLElement>("[data-marquee]")) gsap.to(el, { xPercent: 22 * Number(el.dataset.marquee), ease: "none", scrollTrigger: { trigger: el.parentElement, start: "top bottom", end: "bottom top", scrub: 0.6 } });
        for (const el of pick("[data-tilt]")) gsap.fromTo(el, { rotateX: wide ? 24 : 10, scale: wide ? 0.93 : 0.97, transformOrigin: "50% 100%" }, { rotateX: 0, scale: 1, ease: "none", scrollTrigger: { trigger: el, start: "top 96%", end: "top 34%", scrub: 0.5 } });
        for (const el of gsap.utils.toArray<HTMLElement>("[data-week-line]")) gsap.fromTo(el, { scaleY: 0 }, { scaleY: 1, ease: "none", scrollTrigger: { trigger: el, start: "top 65%", end: "bottom 65%", scrub: 0.4 } });
        for (const el of gsap.utils.toArray<HTMLElement>("[data-journey]")) {
          const tell = (p: number) => el.dispatchEvent(new CustomEvent("journey", { detail: p }));
          ScrollTrigger.create({ trigger: el, start: "top 62%", end: "bottom 92%", onUpdate: (s) => tell(s.progress), onRefresh: (s) => tell(s.progress) });
        }
      });
      undo = () => mm.revert();
      settle();
      document.fonts?.ready.then(() => { if (!dead) { ScrollTrigger.refresh(); settle(); } });
    };
    const idle = window.requestIdleCallback ?? ((f: () => void) => window.setTimeout(f, 600));
    const id = idle(() => void start(), { timeout: 2500 });
    return () => {
      dead = true;
      INPUTS.forEach((n) => removeEventListener(n, mine));
      (window.cancelIdleCallback ?? clearTimeout)(id as number);
      undo();
    };
  }, []);
  return null;
}
