/**
 * One GSAP pass over a rendered landing page. It works from the DOM, so every layout (and any new one)
 * is animated without per-component code. Each element is returned to its own CSS when its tween ends,
 * so a finished page looks exactly like the page without motion.
 *
 * Opt-outs / hints for components:
 *   data-gsap-skip            leave this subtree alone
 *   data-gsap-rail="y|x|mid"  draw an accent line along a timeline as it scrolls past
 *   data-gsap-line            a connector that grows downward
 */
import type { AnimationStyle } from "@/lib/page-builder/types";

type Gsap = typeof import("gsap").gsap;
type ScrollTriggerT = typeof import("gsap/ScrollTrigger").ScrollTrigger;
type SplitTextT = typeof import("gsap/SplitText").SplitText;
type Vars = Record<string, unknown>;

export interface DirectorLibs {
  gsap: Gsap;
  ScrollTrigger: ScrollTriggerT;
  SplitText: SplitTextT;
}

/** Properties GSAP may write. Cleared afterwards so CSS (hover lift, offsets) takes over again. */
const CLEAR = "transform,translate,rotate,scale,opacity,filter,clipPath,transformOrigin";

/** Entrance recipes. `i` lets a recipe alternate between siblings. */
const RECIPES: Record<string, (i: number) => Vars> = {
  rise: () => ({ y: 36, opacity: 0 }),
  sides: (i) => ({ x: i % 2 ? 44 : -44, opacity: 0 }),
  zoom: () => ({ scale: 0.9, y: 18, opacity: 0 }),
  tilt: () => ({ rotationX: -28, y: 30, opacity: 0, transformPerspective: 900, transformOrigin: "50% 100%" }),
  wipe: () => ({ clipPath: "inset(0% 0% 100% 0%)", y: 22 }),
  focus: () => ({ filter: "blur(12px)", y: 20, opacity: 0 }),
  slide: () => ({ x: -32, opacity: 0 }),
};

/** Each page style keeps to its own family of recipes, so a page feels like one piece. */
const FLAVOURS: Record<Exclude<AnimationStyle, "none">, { cycle: string[]; ease: string; duration: number; heading: "lines" | "words" | "chars" }> = {
  "soft-fade": { cycle: ["rise", "zoom", "rise", "sides"], ease: "power2.out", duration: 0.8, heading: "lines" },
  "bold-slide": { cycle: ["sides", "tilt", "rise", "zoom"], ease: "power4.out", duration: 0.95, heading: "words" },
  typewriter: { cycle: ["wipe", "slide", "rise", "wipe"], ease: "power3.out", duration: 0.75, heading: "chars" },
  "blur-stagger": { cycle: ["focus", "zoom", "focus", "rise"], ease: "power3.out", duration: 1, heading: "words" },
};

const isElement = (n: Element): n is HTMLElement => n instanceof HTMLElement;
const visibleChildren = (el: Element) =>
  Array.from(el.children).filter(isElement).filter((c) => {
    if (c.matches("script,style,link,template,.sr-only,[data-gsap-skip]")) return false;
    const s = getComputedStyle(c);
    return s.display !== "none" && !(s.position === "absolute" && c.getAttribute("aria-hidden") === "true");
  });

/** A list, table body or repeated card grid: its children animate one after another. */
function isGroup(el: HTMLElement, kids: HTMLElement[]) {
  if (kids.length < 2) return false;
  if (el.matches("ul,ol,dl,tbody")) return true;
  const display = getComputedStyle(el).display;
  if (!display.includes("grid") && !display.includes("flex")) return false;
  return kids.every((k) => k.tagName === kids[0].tagName) && !kids.some((k) => k.querySelector("h1,h2,form"));
}

interface Found {
  headings: HTMLElement[];
  blocks: HTMLElement[];
  groups: HTMLElement[][];
}

/** Split a section into headings, standalone blocks and staggered groups with no overlap between them. */
function collect(node: HTMLElement, out: Found, depth = 0) {
  for (const child of visibleChildren(node)) {
    if (child.matches("h1,h2")) {
      out.headings.push(child);
      continue;
    }
    if (child.matches("form,table,button,a,p,img,svg,.pro-strip,.overflow-x-auto") || depth > 7) {
      const rows = child.matches("table") ? Array.from(child.querySelectorAll<HTMLElement>("tbody > tr")) : [];
      if (rows.length > 1) out.groups.push(rows);
      else out.blocks.push(child);
      continue;
    }
    const kids = visibleChildren(child);
    const holdsStructure = child.querySelector("h1,h2,ul,ol,table,form,[class*='grid']") !== null;
    if (isGroup(child, kids)) out.groups.push(kids);
    else if (kids.length && (holdsStructure || depth < 1)) collect(child, out, depth + 1);
    else out.blocks.push(child);
  }
}

/** Numbers such as "90 Min", "₹0", "4,000+" count up from zero. Only untouched text leaves qualify. */
function countUp({ gsap }: DirectorLibs, root: HTMLElement) {
  const NUMBER = /^(\D{0,3})(\d[\d,]*)(\+|%|x|\s?[A-Za-z]{0,10}\+?)?$/;
  root.querySelectorAll<HTMLElement>("main p, main dd, main dt, main span, main strong, main div").forEach((el) => {
    if (el.childNodes.length !== 1 || el.firstChild?.nodeType !== Node.TEXT_NODE) return;
    if (parseFloat(getComputedStyle(el).fontSize) < 20) return;
    const node = el.firstChild as Text;
    const original = node.nodeValue ?? "";
    const m = original.trim().match(NUMBER);
    if (!m) return;
    const target = Number(m[2].replace(/,/g, ""));
    if (!Number.isFinite(target) || target < 2) return;
    const state = { v: 0 };
    gsap.to(state, {
      v: target,
      duration: 1.6,
      ease: "power2.out",
      scrollTrigger: { trigger: el, start: "top 90%", once: true },
      onUpdate: () => {
        const n = Math.round(state.v);
        node.nodeValue = `${m[1]}${m[2].includes(",") ? n.toLocaleString("en-IN") : n}${m[3] ?? ""}`;
      },
      onComplete: () => {
        node.nodeValue = original;
      },
    });
  });
}

/** Buttons lean toward a mouse pointer. Returns the listener cleanup. */
function magnetic({ gsap }: DirectorLibs, root: HTMLElement) {
  if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return () => {};
  const offs: (() => void)[] = [];
  root.querySelectorAll<HTMLElement>(".rt-btn").forEach((btn) => {
    if (btn.closest("form,header,[data-gsap-skip]")) return;
    const move = (e: PointerEvent) => {
      const r = btn.getBoundingClientRect();
      gsap.to(btn, { x: (e.clientX - r.left - r.width / 2) * 0.18, y: (e.clientY - r.top - r.height / 2) * 0.3, duration: 0.35, ease: "power3.out", overwrite: "auto" });
    };
    const leave = () => gsap.to(btn, { x: 0, y: 0, duration: 0.6, ease: "elastic.out(1,0.45)", overwrite: "auto", clearProps: CLEAR });
    btn.addEventListener("pointermove", move);
    btn.addEventListener("pointerleave", leave);
    offs.push(() => {
      btn.removeEventListener("pointermove", move);
      btn.removeEventListener("pointerleave", leave);
    });
  });
  return () => offs.forEach((off) => off());
}

/** Animate the page under `root`. Returns a cleanup that restores the untouched DOM. */
export function directPage(libs: DirectorLibs, root: HTMLElement, style: Exclude<AnimationStyle, "none">, progress: HTMLElement | null) {
  const { gsap, ScrollTrigger, SplitText } = libs;
  gsap.registerPlugin(ScrollTrigger, SplitText);
  const flavour = FLAVOURS[style] ?? FLAVOURS["soft-fade"];
  let offMagnetic = () => {};

  const busy = (els: HTMLElement[], on: boolean) => els.forEach((e) => e.toggleAttribute("data-gsap-busy", on));
  /** Tween from the recipe's offset to wherever CSS puts the element, then hand it back. */
  const enter = (tl: gsap.core.Timeline, els: HTMLElement[], recipe: string, at: number | string, stagger = 0.09) => {
    if (!els.length) return;
    els.forEach((el, i) => {
      busy([el], true);
      const from = RECIPES[recipe](i) as gsap.TweenVars;
      const to: gsap.TweenVars = {
        x: 0,
        y: 0,
        scale: 1,
        rotationX: 0,
        opacity: Number(getComputedStyle(el).opacity) || 1,
        duration: flavour.duration,
        ease: flavour.ease,
        clearProps: CLEAR,
        onComplete: () => busy([el], false),
      };
      if ("filter" in from) to.filter = "blur(0px)";
      if ("clipPath" in from) to.clipPath = "inset(0% 0% -8% 0%)";
      tl.fromTo(el, from, to, typeof at === "number" ? at + i * stagger : i ? `<${stagger}` : at);
    });
  };

  const heading = (tl: gsap.core.Timeline, el: HTMLElement, at: number | string) => {
    // SplitText rewrites markup, so it is only safe on a heading React treats as a single string.
    const plain = el.childNodes.length === 1 && el.firstChild?.nodeType === Node.TEXT_NODE;
    if (!plain) return enter(tl, [el], "wipe", at);
    const kind = flavour.heading;
    const split = SplitText.create(el, { type: kind === "chars" ? "words,chars" : kind === "words" ? "lines,words" : "lines", mask: kind === "chars" ? undefined : "lines" });
    const parts = kind === "chars" ? split.chars : kind === "words" ? split.words : split.lines;
    tl.from(
      parts,
      {
        ...(kind === "chars" ? { opacity: 0, y: 8 } : { yPercent: 110 }),
        duration: kind === "chars" ? 0.3 : flavour.duration,
        ease: flavour.ease,
        stagger: kind === "chars" ? Math.min(0.025, 0.7 / Math.max(parts.length, 1)) : 0.07,
        onComplete: () => split.revert(),
      },
      at
    );
  };

  const ctx = gsap.context(() => {
    const sections = Array.from(root.querySelectorAll<HTMLElement>("main section, footer")).filter(
      (s) => !s.parentElement?.closest("section") && !s.closest("[data-gsap-skip]")
    );

    sections.forEach((section, index) => {
      const found: Found = { headings: [], blocks: [], groups: [] };
      collect(section, found);
      const intro = index === 0;
      // Without the server-side "pending" hold the first screen is already visible: leave it, don't blink it.
      if (intro && root.getAttribute("data-gsap") !== "pending") return;
      const tl = gsap.timeline(intro ? { delay: 0.05 } : { scrollTrigger: { trigger: section, start: "top 82%", once: true } });
      const recipe = intro ? (style === "blur-stagger" ? "focus" : "rise") : flavour.cycle[index % flavour.cycle.length];

      if (section.tagName === "FOOTER") {
        enter(tl, [...found.blocks, ...found.groups.flat()], "rise", 0, 0.05);
        return;
      }
      found.headings.forEach((h) => heading(tl, h, 0));
      // Long lists stagger faster so the last item is never far behind the first.
      enter(tl, found.blocks, intro ? recipe : "rise", found.headings.length ? 0.15 : 0, 0.08);
      found.groups.forEach((group, g) => {
        const rows = group[0].matches("li,tr") && group[0].getBoundingClientRect().width > section.clientWidth * 0.55;
        enter(tl, group, rows ? "slide" : recipe, 0.25 + g * 0.15, Math.min(0.1, 0.6 / group.length));
      });
    });

    // Timeline rails fill as the reader moves past them.
    root.querySelectorAll<HTMLElement>("[data-gsap-rail]").forEach((rail) => {
      gsap.fromTo(rail, { "--gsap-line": 0 }, { "--gsap-line": 1, ease: "none", scrollTrigger: { trigger: rail, start: "top 75%", end: "bottom 55%", scrub: 0.4 } });
    });
    root.querySelectorAll<HTMLElement>("[data-gsap-line]").forEach((line) => {
      gsap.from(line, { scaleY: 0, transformOrigin: "50% 0%", ease: "none", scrollTrigger: { trigger: line, start: "top 80%", end: "bottom 60%", scrub: 0.4 } });
    });

    // Dark bands open out to full width as they arrive.
    root.querySelectorAll<HTMLElement>("main [data-band-inverted]").forEach((band) => {
      gsap.fromTo(
        band,
        { clipPath: "inset(0% 4% 0% 4% round 28px)" },
        { clipPath: "inset(0% 0% 0% 0% round 0px)", ease: "none", scrollTrigger: { trigger: band, start: "top 95%", end: "top 45%", scrub: 0.3 } }
      );
    });

    countUp(libs, root);

    if (progress) {
      gsap.fromTo(progress, { scaleX: 0 }, { scaleX: 1, ease: "none", scrollTrigger: { start: 0, end: "max", scrub: 0.2 } });
    }

    // The navbar steps aside while reading down and returns on the way up.
    const nav = root.querySelector<HTMLElement>(":scope > header, :scope > .sticky");
    if (nav) {
      let hidden = false;
      const show = (value: boolean) => {
        if (value === !hidden) return;
        hidden = !value;
        gsap.to(nav, { yPercent: value ? 0 : -110, duration: 0.35, ease: "power2.out", overwrite: "auto" });
      };
      ScrollTrigger.create({
        start: 0,
        end: "max",
        onUpdate: (self) => show(self.direction < 0 || self.scroll() < 420 || nav.contains(document.activeElement) || nav.querySelector("[aria-expanded='true']") !== null),
      });
    }

    offMagnetic = magnetic(libs, root);
  }, root);

  // Accordions, tabs and late fonts change the page height; trigger points must follow.
  let timer = 0;
  const refresh = () => {
    window.clearTimeout(timer);
    timer = window.setTimeout(() => ScrollTrigger.refresh(true), 200);
  };
  const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(refresh);
  observer?.observe(root);
  void document.fonts?.ready.then(refresh);

  return () => {
    window.clearTimeout(timer);
    observer?.disconnect();
    offMagnetic();
    ctx.revert();
    root.querySelectorAll("[data-gsap-busy]").forEach((e) => e.removeAttribute("data-gsap-busy"));
  };
}
