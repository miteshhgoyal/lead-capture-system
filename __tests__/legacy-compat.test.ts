import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { createElement, type ComponentType } from "react";
import { renderToString } from "react-dom/server";
import { LandingPage } from "../components/landing/LandingPage";
import { resolvePage, type PagePlan, type PartnerView } from "../components/landing/page-context";
import { AnimationProvider } from "../components/landing/motion";
import { DEFAULT_SETTINGS } from "../lib/defaults";
import type { CoreSectionKey, SectionKey } from "../lib/page-builder/types";
import * as navbar from "../components/landing/sections/navbar";
import * as navbarMore from "../components/landing/sections/navbar-more";
import * as hero from "../components/landing/sections/hero";
import * as heroMore from "../components/landing/sections/hero-more";
import * as features from "../components/landing/sections/features";
import * as featuresMore from "../components/landing/sections/features-more";
import * as steps from "../components/landing/sections/steps";
import * as stepsMore from "../components/landing/sections/steps-more";
import * as mentor from "../components/landing/sections/mentor";
import * as mentorMore from "../components/landing/sections/mentor-more";
import * as stats from "../components/landing/sections/stats";
import * as statsMore from "../components/landing/sections/stats-more";
import * as testimonials from "../components/landing/sections/testimonials";
import * as testimonialsMore from "../components/landing/sections/testimonials-more";
import * as offer from "../components/landing/sections/offer";
import * as offerMore from "../components/landing/sections/offer-more";
import * as faq from "../components/landing/sections/faq";
import * as faqMore from "../components/landing/sections/faq-more";
import * as cta from "../components/landing/sections/cta";
import * as ctaMore from "../components/landing/sections/cta-more";
import * as footer from "../components/landing/sections/footer";
import * as footerMore from "../components/landing/sections/footer-more";

const MODULES: Record<CoreSectionKey, Record<string, unknown>> = {
  navbar: { ...navbar, ...navbarMore },
  hero: { ...hero, ...heroMore },
  features: { ...features, ...featuresMore },
  steps: { ...steps, ...stepsMore },
  mentor: { ...mentor, ...mentorMore },
  stats: { ...stats, ...statsMore },
  testimonials: { ...testimonials, ...testimonialsMore },
  offer: { ...offer, ...offerMore },
  faq: { ...faq, ...faqMore },
  cta: { ...cta, ...ctaMore },
  footer: { ...footer, ...footerMore },
};

function getSyncVariant(section: SectionKey, variantId: string) {
  const idx = variantId.split("_")[1] || "1";
  const exportName = `${section[0].toUpperCase()}${section.slice(1)}${idx}`;
  const set = MODULES[section as CoreSectionKey];
  return (set[exportName] ?? set[`${section[0].toUpperCase()}${section.slice(1)}1`]) as ComponentType<{
    content: unknown;
    ctx: unknown;
  }>;
}

interface BaselineFixture {
  name: string;
  partner: PartnerView;
  plan: PagePlan;
  pageHtml: string;
  sectionsHtml: string;
}

const FIXTURES = [
  "baseline-legacy.json",
  "baseline-partner-with-testimonials.json",
  "baseline-partner-no-testimonials.json",
];

describe("legacy backward compatibility", () => {
  it("renders all 3 baseline LandingPage root shells identically before any async chunk tick", () => {
    for (const file of FIXTURES) {
      const fixture = JSON.parse(
        readFileSync(join(__dirname, "fixtures", "legacy-baseline", file), "utf8")
      ) as BaselineFixture;

      const pageHtml = renderToString(
        createElement(LandingPage, {
          partner: fixture.partner,
          settings: DEFAULT_SETTINGS,
          isCustomPartner: true,
          page: fixture.plan,
          preview: true,
        })
      );
      if (process.env.UPDATE_BASELINE) {
        writeFileSync(join(__dirname, "fixtures", "legacy-baseline", file), JSON.stringify({ ...fixture, pageHtml }, null, 2));
        continue;
      }
      assert.equal(pageHtml, fixture.pageHtml, `${fixture.name}: root page HTML drifted`);
    }
  });

  for (const file of FIXTURES) {
    it(`renders every section of ${file} pixel-identically (HTML before == after)`, () => {
      const fixture = JSON.parse(
        readFileSync(join(__dirname, "fixtures", "legacy-baseline", file), "utf8")
      ) as BaselineFixture;

      const resolved = resolvePage({
        partner: fixture.partner,
        settings: DEFAULT_SETTINGS,
        isCustomPartner: true,
        plan: fixture.plan,
        preview: true,
      });

      const sectionsHtml = resolved.order
        .map((sec) => {
          const Cmp = getSyncVariant(sec, fixture.plan.layoutConfig[sec]!);
          return renderToString(
            createElement(
              AnimationProvider,
              { style: fixture.plan.themeConfig.animationStyle } as Parameters<typeof AnimationProvider>[0],
              createElement(Cmp, { content: resolved.content[sec], ctx: resolved.ctx })
            )
          );
        })
        .join("\n");

      if (process.env.UPDATE_BASELINE) {
        writeFileSync(join(__dirname, "fixtures", "legacy-baseline", file), JSON.stringify({ ...fixture, sectionsHtml }, null, 2));
        return;
      }
      // The footer prints the current year; the baselines were captured in 2026.
      const sameYear = sectionsHtml.replaceAll(String(new Date().getFullYear()), "2026");
      assert.equal(sameYear, fixture.sectionsHtml, `${fixture.name}: section HTML drifted`);
    });
  }
});
