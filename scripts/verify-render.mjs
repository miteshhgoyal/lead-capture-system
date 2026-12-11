import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";

const require = createRequire(import.meta.url);
const ROOT = process.cwd();

async function resolvePkg(pkgName) {
  const pnpmKey = pkgName.replace("/", "+") + "@";
  const pnpmRoot = path.join(ROOT, "node_modules", ".pnpm");
  const pnpmMatch = fs.existsSync(pnpmRoot)
    ? fs.readdirSync(pnpmRoot).find((d) => d.startsWith(pnpmKey))
    : null;
  const candidates = [
    path.join(ROOT, "node_modules", pkgName),
    pnpmMatch ? path.join(pnpmRoot, pnpmMatch, "node_modules", pkgName) : "",
    path.join(process.env.APPDATA || "", "npm", "node_modules", pkgName),
    path.join("C:/Users/mites/AppData/Roaming/npm/node_modules", pkgName),
  ];
  for (const cand of candidates) {
    if (cand && fs.existsSync(cand)) {
      try {
        return require(cand);
      } catch {
        const pkgJson = JSON.parse(fs.readFileSync(path.join(cand, "package.json"), "utf8"));
        const exp = pkgJson.exports?.["."];
        const rel =
          typeof exp === "string"
            ? exp
            : exp?.import || exp?.default || pkgJson.module || pkgJson.main || "index.js";
        return await import(pathToFileURL(path.join(cand, typeof rel === "string" ? rel : rel.default)).href);
      }
    }
  }
  return require(pkgName);
}

const esbuild = await resolvePkg("esbuild");
const { compile } = await resolvePkg("@tailwindcss/node");
const { chromium } = await resolvePkg("playwright");

const ARCHETYPES = ["dev-tool", "consumer-app", "portfolio", "local-service", "editorial-luxury"];
const SEEDS = [101, 209, 317, 433, 557];

const SAMPLE_BRIEFS = {
  "dev-tool": {
    archetype: "dev-tool",
    brandName: "Kestrel CLI",
    tagline: "Ship Verified Builds In Milliseconds",
    offer: "Standalone incremental compiler & watch daemon with zero external runtime deps.",
    primaryCta: "Install CLI",
    ctaMode: "email",
  },
  "consumer-app": {
    archetype: "consumer-app",
    brandName: "Folio Note",
    tagline: "A Quiet Shelf For Daily Thinking",
    offer: "Calm offline-first capture with device-encrypted Markdown sync.",
    primaryCta: "Send Download Link",
    ctaMode: "email",
  },
  portfolio: {
    archetype: "portfolio",
    brandName: "Aarav Studio",
    tagline: "Interfaces Built With Editorial Restraint",
    offer: "Principal-led design systems and production React engineering.",
    primaryCta: "Start A Conversation",
    ctaMode: "button",
  },
  "local-service": {
    archetype: "local-service",
    brandName: "Northside Mechanical",
    tagline: "Honest Home Repairs. Upfront Flat Quotes",
    offer: "Same-day neighborhood dispatch backed by a 24-month written warranty.",
    primaryCta: "Call Dispatch Now",
    ctaMode: "call",
    phone: "+15552348910",
  },
  "editorial-luxury": {
    archetype: "editorial-luxury",
    brandName: "Sable Atelier",
    tagline: "Objects Shaped For Quiet Permanence",
    offer: "Small-batch oak-bark leather and cast brass finished by hand.",
    primaryCta: "Request Private Lookbook",
    ctaMode: "button",
  },
};

function median(nums) {
  if (!nums.length) return 0;
  const s = [...nums].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "fcl-verify-render-"));

try {
  // 1. Build standalone renderer bundle cleanly inside OS temp dir (no Next server startup needed, no repo writes)
  const shimsDir = path.join(tmpDir, "shims");
  fs.mkdirSync(shimsDir, { recursive: true });
  fs.writeFileSync(
    path.join(shimsDir, "next-link.tsx"),
    `import React from "react"; export default function Link({ href, children, ...rest }: any) { return <a href={href || "#"} {...rest}>{children}</a>; }`
  );
  fs.writeFileSync(
    path.join(shimsDir, "next-dynamic.tsx"),
    `import React from "react";
export default function dynamic(loader: () => Promise<any>) {
  const s = String(loader);
  if (s.includes("PartnerSignupForm") || s.includes("AsciiMonogramCanvas")) {
    return function Noop() { return null; };
  }
  const ReactDOMComp = (props: any) => {
    const [Comp, setComp] = React.useState<any>(null);
    React.useEffect(() => {
      let alive = true;
      loader().then((m) => { if (alive) setComp(() => m.default || m); });
      return () => { alive = false; };
    }, []);
    return Comp ? React.createElement(Comp, props) : null;
  };
  return ReactDOMComp;
}`
  );
  fs.writeFileSync(
    path.join(shimsDir, "next-theme.tsx"),
    `import React from "react"; export function useThemeMode() { return { mode: "light", toggle: () => {} }; }`
  );

  // Sync section loader wrapper for SSR/browser static rendering
  const entryTsx = `
import React from "react";
import { renderToString } from "react-dom/server";
import { generateProPartnerPage } from "${ROOT.replace(/\\/g, "/")}/lib/page-builder/generate";
import { resolvePage } from "${ROOT.replace(/\\/g, "/")}/components/landing/page-context";
import { DEFAULT_SETTINGS } from "${ROOT.replace(/\\/g, "/")}/lib/defaults";
import { LandingPageClient } from "${ROOT.replace(/\\/g, "/")}/components/landing/LandingPageClient";
import * as navbarPro from "${ROOT.replace(/\\/g, "/")}/components/landing/pro/sections/navbar-pro";
import * as heroPro from "${ROOT.replace(/\\/g, "/")}/components/landing/pro/sections/hero-pro";
import * as featuresPro from "${ROOT.replace(/\\/g, "/")}/components/landing/pro/sections/features-pro";
import * as stepsPro from "${ROOT.replace(/\\/g, "/")}/components/landing/pro/sections/steps-pro";
import * as mentorPro from "${ROOT.replace(/\\/g, "/")}/components/landing/pro/sections/mentor-pro";
import * as statsPro from "${ROOT.replace(/\\/g, "/")}/components/landing/pro/sections/stats-pro";
import * as testimonialsPro from "${ROOT.replace(/\\/g, "/")}/components/landing/pro/sections/testimonials-pro";
import * as offerPro from "${ROOT.replace(/\\/g, "/")}/components/landing/pro/sections/offer-pro";
import * as faqPro from "${ROOT.replace(/\\/g, "/")}/components/landing/pro/sections/faq-pro";
import * as ctaPro from "${ROOT.replace(/\\/g, "/")}/components/landing/pro/sections/cta-pro";
import * as footerPro from "${ROOT.replace(/\\/g, "/")}/components/landing/pro/sections/footer-pro";

// Ensure all Pro section chunks resolve synchronously in static verification render
const SYNC_PRO: Record<string, Record<string, any>> = {
  navbar: { navbar_pro1: navbarPro.NavbarPro1, navbar_pro2: navbarPro.NavbarPro2 },
  hero: {
    hero_pro1: heroPro.HeroPro1, hero_pro2: heroPro.HeroPro2, hero_pro3: heroPro.HeroPro3,
    hero_pro4: heroPro.HeroPro4, hero_pro5: heroPro.HeroPro5, hero_pro6: heroPro.HeroPro6, hero_pro7: heroPro.HeroPro7,
  },
  features: {
    features_pro1: featuresPro.FeaturesPro1, features_pro2: featuresPro.FeaturesPro2,
    features_pro3: featuresPro.FeaturesPro3, features_pro4: featuresPro.FeaturesPro4,
  },
  steps: {
    steps_pro1: stepsPro.StepsPro1, steps_pro2: stepsPro.StepsPro2,
    steps_pro3: stepsPro.StepsPro3, steps_pro4: stepsPro.StepsPro4,
  },
  mentor: { mentor_pro1: mentorPro.MentorPro1, mentor_pro2: mentorPro.MentorPro2, mentor_pro3: mentorPro.MentorPro3 },
  stats: { stats_pro1: statsPro.StatsPro1, stats_pro2: statsPro.StatsPro2, stats_pro3: statsPro.StatsPro3 },
  testimonials: {
    testimonials_pro1: testimonialsPro.TestimonialsPro1, testimonials_pro2: testimonialsPro.TestimonialsPro2,
    testimonials_pro3: testimonialsPro.TestimonialsPro3, testimonials_pro4: testimonialsPro.TestimonialsPro4,
  },
  offer: {
    offer_pro1: offerPro.OfferPro1, offer_pro2: offerPro.OfferPro2,
    offer_pro3: offerPro.OfferPro3, offer_pro4: offerPro.OfferPro4,
  },
  faq: {
    faq_pro1: faqPro.FaqPro1, faq_pro2: faqPro.FaqPro2,
    faq_pro3: faqPro.FaqPro3, faq_pro4: faqPro.FaqPro4,
  },
  cta: { cta_pro1: ctaPro.CtaPro1, cta_pro2: ctaPro.CtaPro2, cta_pro3: ctaPro.CtaPro3 },
  footer: { footer_pro1: footerPro.FooterPro1, footer_pro2: footerPro.FooterPro2 },
};

export function renderSampleHtml(archetype: any, seed: number, brief: any) {
  const plan = generateProPartnerPage(
    {
      name: brief.brandName,
      tagline: brief.tagline,
      theme: { primaryColor: "#004fec" },
      testimonials: [{ name: "Riya Verma", role: "Lead", quote: "Measured craft and clear delivery." }],
    },
    { seed, archetype, brief }
  );
  const resolved = resolvePage({
    partner: {
      name: brief.brandName,
      tagline: brief.tagline,
      testimonials: [{ name: "Riya Verma", role: "Lead", quote: "Measured craft and clear delivery." }],
    },
    settings: DEFAULT_SETTINGS,
    isCustomPartner: true,
    plan,
  });
  const renderedSections = {
    order: resolved.order,
    content: resolved.content,
    ctx: resolved.ctx,
    themeVars: resolved.themeVars,
  };
  const bodyHtml = renderToString(
    <LandingPageClient
      resolved={renderedSections}
      layoutConfig={plan.layoutConfig}
      animationStyle="soft-fade"
      buttonStyle={plan.themeConfig.buttonStyle}
      typeStyle={plan.themeConfig.typeStyle}
      backdrop={plan.themeConfig.backdrop}
      surface={plan.themeConfig.surface}
      isPro
      styleId={plan.themeConfig.styleId}
      surfaceMode={plan.themeConfig.mode}
      sectionRhythm={plan.themeConfig.sectionRhythm}
      invertedSections={plan.themeConfig.invertedSections}
      variantConfig={plan.variantConfig}
    />
  );
  return { plan, bodyHtml };
}
`;

  // Patch registry to resolve PRO_SECTION_VARIANTS synchronously in our temp verifier bundle via esbuild plugin
  const syncRegistryShimmed = `
import React from "react";
import { Hero1, Hero2, Hero3, Hero4 } from "${ROOT.replace(/\\/g, "/")}/components/landing/sections/hero";
import { Navbar1, Navbar2, Navbar3 } from "${ROOT.replace(/\\/g, "/")}/components/landing/sections/navbar";
import * as navbarPro from "${ROOT.replace(/\\/g, "/")}/components/landing/pro/sections/navbar-pro";
import * as heroPro from "${ROOT.replace(/\\/g, "/")}/components/landing/pro/sections/hero-pro";
import * as featuresPro from "${ROOT.replace(/\\/g, "/")}/components/landing/pro/sections/features-pro";
import * as stepsPro from "${ROOT.replace(/\\/g, "/")}/components/landing/pro/sections/steps-pro";
import * as mentorPro from "${ROOT.replace(/\\/g, "/")}/components/landing/pro/sections/mentor-pro";
import * as statsPro from "${ROOT.replace(/\\/g, "/")}/components/landing/pro/sections/stats-pro";
import * as testimonialsPro from "${ROOT.replace(/\\/g, "/")}/components/landing/pro/sections/testimonials-pro";
import * as offerPro from "${ROOT.replace(/\\/g, "/")}/components/landing/pro/sections/offer-pro";
import * as faqPro from "${ROOT.replace(/\\/g, "/")}/components/landing/pro/sections/faq-pro";
import * as ctaPro from "${ROOT.replace(/\\/g, "/")}/components/landing/pro/sections/cta-pro";
import * as footerPro from "${ROOT.replace(/\\/g, "/")}/components/landing/pro/sections/footer-pro";

export const SECTION_VARIANTS: any = {
  navbar: { navbar_1: Navbar1, navbar_2: Navbar2, navbar_3: Navbar3 },
  hero: { hero_1: Hero1, hero_2: Hero2, hero_3: Hero3, hero_4: Hero4 },
};
export const PRO_SECTION_VARIANTS: any = {
  navbar: { navbar_pro1: navbarPro.NavbarPro1, navbar_pro2: navbarPro.NavbarPro2 },
  hero: { hero_pro1: heroPro.HeroPro1, hero_pro2: heroPro.HeroPro2, hero_pro3: heroPro.HeroPro3, hero_pro4: heroPro.HeroPro4, hero_pro5: heroPro.HeroPro5, hero_pro6: heroPro.HeroPro6, hero_pro7: heroPro.HeroPro7 },
  features: { features_pro1: featuresPro.FeaturesPro1, features_pro2: featuresPro.FeaturesPro2, features_pro3: featuresPro.FeaturesPro3, features_pro4: featuresPro.FeaturesPro4 },
  steps: { steps_pro1: stepsPro.StepsPro1, steps_pro2: stepsPro.StepsPro2, steps_pro3: stepsPro.StepsPro3, steps_pro4: stepsPro.StepsPro4 },
  mentor: { mentor_pro1: mentorPro.MentorPro1, mentor_pro2: mentorPro.MentorPro2, mentor_pro3: mentorPro.MentorPro3 },
  stats: { stats_pro1: statsPro.StatsPro1, stats_pro2: statsPro.StatsPro2, stats_pro3: statsPro.StatsPro3 },
  testimonials: { testimonials_pro1: testimonialsPro.TestimonialsPro1, testimonials_pro2: testimonialsPro.TestimonialsPro2, testimonials_pro3: testimonialsPro.TestimonialsPro3, testimonials_pro4: testimonialsPro.TestimonialsPro4 },
  offer: { offer_pro1: offerPro.OfferPro1, offer_pro2: offerPro.OfferPro2, offer_pro3: offerPro.OfferPro3, offer_pro4: offerPro.OfferPro4 },
  faq: { faq_pro1: faqPro.FaqPro1, faq_pro2: faqPro.FaqPro2, faq_pro3: faqPro.FaqPro3, faq_pro4: faqPro.FaqPro4 },
  cta: { cta_pro1: ctaPro.CtaPro1, cta_pro2: ctaPro.CtaPro2, cta_pro3: ctaPro.CtaPro3 },
  footer: { footer_pro1: footerPro.FooterPro1, footer_pro2: footerPro.FooterPro2 },
};
export function getVariant(section: string, id?: string) {
  return PRO_SECTION_VARIANTS[section]?.[id || ""] || SECTION_VARIANTS[section]?.[id || ""] || SECTION_VARIANTS.hero.hero_1;
}
export function RenderSection({ name, variantId, content, ctx }: any) {
  return React.createElement(getVariant(name, variantId), { content, ctx });
}
`;
  fs.writeFileSync(path.join(shimsDir, "registry-sync.tsx"), syncRegistryShimmed);
  fs.writeFileSync(path.join(tmpDir, "render-entry.tsx"), entryTsx);

  const bundleOut = path.join(tmpDir, "render-bundle.cjs");
  await esbuild.build({
    stdin: {
      contents: entryTsx,
      resolveDir: ROOT,
      loader: "tsx",
      sourcefile: "render-entry.tsx",
    },
    outfile: bundleOut,
    bundle: true,
    platform: "node",
    format: "cjs",
    jsx: "automatic",
    nodePaths: [path.join(ROOT, "node_modules")],
    plugins: [
      {
        name: "verify-shims",
        setup(build) {
          build.onResolve({ filter: /^next\/link$/ }, () => ({ path: path.join(shimsDir, "next-link.tsx") }));
          build.onResolve({ filter: /^next\/dynamic$/ }, () => ({ path: path.join(shimsDir, "next-dynamic.tsx") }));
          build.onResolve({ filter: /^@\/components\/theme-mode$/ }, () => ({ path: path.join(shimsDir, "next-theme.tsx") }));
          build.onResolve({ filter: /components[\\/]landing[\\/]registry$|\.[\\/]registry$/ }, () => ({
            path: path.join(shimsDir, "registry-sync.tsx"),
          }));
          build.onResolve({ filter: /^@\// }, (args) => {
            const rel = args.path.slice(2);
            for (const ext of ["", ".ts", ".tsx", "/index.ts", "/index.tsx"]) {
              const p = path.join(ROOT, rel + ext);
              if (fs.existsSync(p) && fs.statSync(p).isFile()) return { path: p };
            }
            return null;
          });
        },
      },
    ],
  });

  console.log("[verify:render] Compiling CSS and rendering 25 HTML fixtures...");
  // Compile Tailwind v4 CSS once
  const globalsCss = fs.readFileSync(path.join(ROOT, "app", "globals.css"), "utf8");
  const compiler = await compile(globalsCss, {
    base: ROOT,
    onDependency: () => {},
  });

  const { renderSampleHtml } = require(bundleOut);
  const lintOut = path.join(tmpDir, "lint.cjs");
  await esbuild.build({
    entryPoints: [path.join(ROOT, "lib", "page-builder", "copy-lint.ts")],
    outfile: lintOut,
    bundle: true,
    platform: "node",
    format: "cjs",
  });
  const { lintCopyText } = require(lintOut);

  const samples = [];
  const allHtmlParts = [];
  for (const arch of ARCHETYPES) {
    for (const seed of SEEDS) {
      const slug = `${arch}-seed-${seed}`;
      const { plan, bodyHtml } = renderSampleHtml(arch, seed, SAMPLE_BRIEFS[arch]);
      allHtmlParts.push(bodyHtml);
      samples.push({ slug, arch, seed, plan, bodyHtml });
    }
  }

  // Extract classes from rendered HTML + source files for Tailwind compilation
  const classMatches = new Set();
  const classRegex = /class="([^"]+)"/g;
  for (const h of allHtmlParts) {
    let m;
    while ((m = classRegex.exec(h)) !== null) {
      for (const tok of m[1].split(/\s+/)) {
        if (tok) classMatches.add(tok);
      }
    }
  }
  const builtCss = compiler.build([...classMatches]);

  // Write self-contained HTML files to OS temp dir
  const pagesDir = path.join(tmpDir, "pages");
  fs.mkdirSync(pagesDir, { recursive: true });
  for (const s of samples) {
    const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${s.slug}</title>
<style>${builtCss}</style>
</head>
<body class="bg-bg text-ink">
${s.bodyHtml}
</body>
</html>`;
    s.filePath = path.join(pagesDir, `${s.slug}.html`);
    fs.writeFileSync(s.filePath, html);
  }

  console.log("[verify:render] Launching headless Chromium...");
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    const errors = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(msg.text());
    });

    const h1ExpressiveSizes = [];
    const accentShares = [];
    const cardCounts = [];
    const shadowCounts = [];
    let invertedCount = 0;
    let mobileHeightOk = 0;

    for (const s of samples) {
      const url = "file:///" + s.filePath.replace(/\\/g, "/");
      errors.length = 0;
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto(url, { waitUntil: "domcontentloaded" });
      await page.waitForTimeout(60);

      assert.equal(errors.length, 0, `${s.slug} console/page errors: ${errors.join(" | ")}`);

      const metrics = await page.evaluate(() => {
        const h1 = document.querySelector("h1");
        const h1Size = h1 ? parseFloat(getComputedStyle(h1).fontSize) : 0;
        const bodyText = document.body.innerText || "";
        const invertedBands = document.querySelectorAll('[data-band-inverted="true"]').length;

        // Bug 2 overlap check: ModuleCardDeck / pro-sheen vs #lead-form
        const leadForm = document.getElementById("lead-form");
        let overlapDetected = false;
        if (leadForm) {
          const lfRect = leadForm.getBoundingClientRect();
          const deckCards = document.querySelectorAll("#lead-form ~ * .pro-sheen, .pro-sheen");
          for (const card of deckCards) {
            if (leadForm.contains(card) || card.contains(leadForm)) continue;
            const r = card.getBoundingClientRect();
            if (r.width === 0 || r.height === 0) continue;
            const xOverlap = Math.min(lfRect.right, r.right) - Math.max(lfRect.left, r.left);
            const yOverlap = Math.min(lfRect.bottom, r.bottom) - Math.max(lfRect.top, r.top);
            if (xOverlap > 8 && yOverlap > 8) overlapDetected = true;
          }
        }

        // Count visible elements, accent elements, cards, shadows
        const allEls = Array.from(document.querySelectorAll("main *, header *, footer *"));
        let visibleCount = 0;
        let accentElCount = 0;
        let cardCount = 0;
        let shadowCount = 0;

        const parseRgb = (str) => {
          const m = str.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
          return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : null;
        };
        const rootStyle = getComputedStyle(document.querySelector("[data-pro-theme]") || document.body);
        const accentHex = (rootStyle.getPropertyValue("--accent") || "#004fec").trim();

        const probe = document.createElement("span");
        probe.style.color = accentHex;
        probe.style.display = "none";
        document.body.appendChild(probe);
        const targetRgb = parseRgb(getComputedStyle(probe).color);
        probe.remove();

        const nearRgb = (a, b) =>
          a && b && Math.abs(a[0] - b[0]) < 24 && Math.abs(a[1] - b[1]) < 24 && Math.abs(a[2] - b[2]) < 24;

        for (const el of allEls) {
          const cs = getComputedStyle(el);
          if (cs.display === "none" || cs.visibility === "hidden") continue;
          const r = el.getBoundingClientRect();
          if (r.width < 2 || r.height < 2) continue;
          visibleCount++;

          const bgRgb = parseRgb(cs.backgroundColor);
          const colorRgb = parseRgb(cs.color);
          const isAccentBg = bgRgb && cs.backgroundColor !== "rgba(0, 0, 0, 0)" && nearRgb(bgRgb, targetRgb);
          const isAccentText = el.children.length === 0 && nearRgb(colorRgb, targetRgb);
          if (isAccentBg || isAccentText) accentElCount++;

          if (cs.boxShadow && cs.boxShadow !== "none") shadowCount++;

          const rad = parseFloat(cs.borderTopLeftRadius || "0");
          const hasBorder = parseFloat(cs.borderTopWidth || "0") > 0;
          if (rad >= 8 && hasBorder && r.width >= 140 && r.height >= 70 && el.tagName !== "SECTION") {
            cardCount++;
          }
        }

        return {
          h1Size,
          bodyText,
          invertedBands,
          overlapDetected,
          accentShare: visibleCount > 0 ? (accentElCount / visibleCount) * 100 : 0,
          cardCount,
          shadowCount,
        };
      });

      const lintHits = lintCopyText(metrics.bodyText, s.arch);
      assert.equal(lintHits.length, 0, `${s.slug} banned text rendered: ${lintHits.join(", ")}`);
      assert.equal(metrics.overlapDetected, false, `${s.slug} #lead-form overlap detected`);

      if (s.arch === "dev-tool" || s.arch === "portfolio" || s.arch === "editorial-luxury") {
        h1ExpressiveSizes.push(metrics.h1Size);
      }
      accentShares.push(metrics.accentShare);
      cardCounts.push(metrics.cardCount);
      shadowCounts.push(metrics.shadowCount);
      if (metrics.invertedBands >= 1) invertedCount++;

      // Mobile 390 check on the same reused page
      await page.setViewportSize({ width: 390, height: 844 });
      await page.waitForTimeout(40);
      const mobile = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
        scrollHeight: document.documentElement.scrollHeight,
      }));
      assert.ok(
        mobile.scrollWidth <= mobile.innerWidth + 1,
        `${s.slug} horizontal overflow at 390px: scrollWidth=${mobile.scrollWidth} > innerWidth=${mobile.innerWidth}`
      );
      if (mobile.scrollHeight <= 7000) mobileHeightOk++;
    }

    const h1Over80Pct = (h1ExpressiveSizes.filter((px) => px >= 80).length / h1ExpressiveSizes.length) * 100;
    const medAccent = median(accentShares);
    const medCards = median(cardCounts);
    const medShadows = median(shadowCounts);
    const invPct = (invertedCount / samples.length) * 100;
    const mobileOkPct = (mobileHeightOk / samples.length) * 100;

    console.log("=== Render Verification Summary (25 pages) ===");
    console.log(`Expressive H1 >= 80px: ${h1Over80Pct.toFixed(1)}% (sizes: ${h1ExpressiveSizes.map((x) => Math.round(x)).join(",")}px)`);
    console.log(`Median accent element share: ${medAccent.toFixed(2)}% (limit <=8%)`);
    console.log(`Median cards: ${medCards} (limit <=10) | Median shadows: ${medShadows} (limit <=12)`);
    console.log(`Inverted band present: ${invPct.toFixed(1)}% (target >=90%)`);
    console.log(`Mobile height <=7000px: ${mobileOkPct.toFixed(1)}% (target >=80%)`);

    assert.ok(h1Over80Pct >= 60, `Expected >=60% expressive H1 >=80px, got ${h1Over80Pct.toFixed(1)}%`);
    assert.ok(medAccent <= 8, `Expected median accent share <=8%, got ${medAccent.toFixed(2)}%`);
    assert.ok(medCards <= 10, `Expected median cards <=10, got ${medCards}`);
    assert.ok(medShadows <= 12, `Expected median shadows <=12, got ${medShadows}`);
    assert.ok(invPct >= 90, `Expected >=90% pages with >=1 inverted band, got ${invPct.toFixed(1)}%`);
    assert.ok(mobileOkPct >= 80, `Expected >=80% pages with mobile height <=7000px, got ${mobileOkPct.toFixed(1)}%`);

    console.log("ALL verify:render CHECKS PASSED");
  } finally {
    await browser.close();
  }
} finally {
  fs.rmSync(tmpDir, { recursive: true, force: true });
}
