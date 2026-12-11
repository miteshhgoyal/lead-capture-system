"use client";

import { ArrowRight, ExternalLink } from "lucide-react";
import { getArchetypeWidgetBundle } from "@/lib/page-builder/archetype-data";
import { resolveVariant } from "@/lib/page-builder/variants";
import type { SectionProps } from "../../sections/types";
import { BrandLogo, Container, CtaButton, Section, initials } from "../../sections/ui";
import { AsciiMonogramAccent } from "../visuals/AsciiMonogramAccent";
import { ScrollExpandFrame } from "../visuals/ScrollExpandFrame";
import { ProBandHeader } from "./_shared";

type MentorProps = SectionProps<"mentor">;

function SocialRow({ socialLinks }: { socialLinks?: MentorProps["ctx"]["socialLinks"] }) {
  if (!socialLinks) return null;
  const links = [
    { label: "YouTube", href: socialLinks.youtube },
    { label: "Instagram", href: socialLinks.instagram },
    { label: "X", href: socialLinks.twitter },
    { label: "Website", href: socialLinks.website },
  ].filter((l): l is { label: string; href: string } => Boolean(l.href));

  if (links.length === 0) return null;
  return (
    <div className="mt-4 flex flex-wrap gap-2">
      {links.map((l) => (
        <a
          key={l.label}
          href={l.href}
          target="_blank"
          rel="noopener noreferrer"
          className="pro-mono inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-hairline-strong bg-bg px-3 text-[11px] font-medium uppercase tracking-wider text-ink transition hover:border-accent"
        >
          {l.label} <ExternalLink className="size-3 text-mute" aria-hidden="true" />
        </a>
      ))}
    </div>
  );
}

/** Profile paired with ScrollExpandFrame showcase & social links. */
export function MentorPro1({ content, ctx }: MentorProps) {
  const bundle = getArchetypeWidgetBundle(ctx.archetype);
  const expandVar = resolveVariant<{
    media: "gradient" | "image" | "video";
    radius: "soft" | "sharp" | "pill";
    zoom: boolean;
    sticky: boolean;
  }>("visual_scroll-expand", ctx.variantConfig);

  return (
    <Section id="mentor" className="border-t border-hairline py-16 lg:py-24">
      <Container>
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="space-y-4 lg:col-span-5">
            <ProBandHeader align="left" eyebrow={content.badge} title={ctx.mentorName} subtitle={content.role} />
            <p className="pro-measure text-sm leading-relaxed text-mute sm:text-base">{ctx.mentorBio || content.body}</p>
            <SocialRow socialLinks={ctx.socialLinks} />
            <div className="pt-2">
              <CtaButton className="min-h-[44px] px-5 py-2.5 text-sm">
                {content.ctaLabel} <ArrowRight className="size-4" aria-hidden="true" />
              </CtaButton>
            </div>
          </div>

          <div className="lg:col-span-7">
            <ScrollExpandFrame
              title={content.title || ctx.brandName}
              subtitle={content.role}
              mentorName={ctx.mentorName}
              videoUrl={ctx.introVideoUrl}
              badgeText={bundle.scrollExpandBadge}
              tags={bundle.scrollExpandTags}
              media={expandVar.media}
              radius={expandVar.radius}
              zoom={expandVar.zoom}
              sticky={expandVar.sticky}
            />
          </div>
        </div>
      </Container>
    </Section>
  );
}

/** Clean ruled dossier card. */
export function MentorPro2({ content, ctx }: MentorProps) {
  const bundle = getArchetypeWidgetBundle(ctx.archetype);

  return (
    <Section id="mentor" className="rt-tint border-t border-hairline py-16 lg:py-24">
      <Container size="lg">
        <div className="overflow-hidden rounded-[var(--radius-2xl,1rem)] border border-hairline-strong bg-card">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline bg-bg-alt/60 px-6 py-3 sm:px-8">
            <span
              className="pro-mono text-[10px] font-bold uppercase tracking-[0.14em]"
              style={{ color: "var(--accent-text, var(--accent))" }}
            >
              {content.role}
            </span>
            <span className="pro-mono text-[10px] uppercase tracking-wider text-mute">{content.badge}</span>
          </div>

          <div className="grid grid-cols-1 gap-8 p-6 sm:p-8 lg:grid-cols-12 lg:items-center">
            <div className="flex items-center gap-5 lg:col-span-7">
              <div className="flex size-20 shrink-0 items-center justify-center rounded-2xl border border-hairline-strong bg-bg text-2xl font-extrabold text-ink sm:size-24">
                {ctx.logoUrl ? <BrandLogo ctx={ctx} className="h-14" /> : initials(ctx.mentorName)}
              </div>
              <div className="min-w-0">
                <div className="pro-mono text-[11px] font-semibold uppercase tracking-widest text-mute">{content.role}</div>
                <h2 className="rt-h mt-1 text-2xl font-bold tracking-tight text-ink sm:text-3xl">{ctx.mentorName}</h2>
                <p className="pro-measure mt-2 text-sm leading-relaxed text-mute sm:text-base">{ctx.mentorBio || content.body}</p>
                <SocialRow socialLinks={ctx.socialLinks} />
              </div>
            </div>

            <dl className="divide-y divide-hairline border-t border-hairline text-xs lg:col-span-5 lg:border-l lg:border-t-0 lg:pl-8">
              <div className="flex items-center justify-between py-2.5">
                <dt className="pro-mono uppercase tracking-wider text-mute">Focus</dt>
                <dd className="font-semibold text-ink">{bundle.ticketSpecs[0]?.label}</dd>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <dt className="pro-mono uppercase tracking-wider text-mute">Studio</dt>
                <dd className="font-semibold text-ink">{ctx.brandName}</dd>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <dt className="pro-mono uppercase tracking-wider text-mute">Standard</dt>
                <dd className="font-semibold text-up">{bundle.ticketSpecs[2]?.label}</dd>
              </div>
            </dl>
          </div>
        </div>
      </Container>
    </Section>
  );
}

/** Technical/cinema dossier with lazy desktop-only AsciiMonogramAccent emblem. */
export function MentorPro3({ content, ctx }: MentorProps) {
  const asciiVar = resolveVariant<{ charset: "rampA" | "rampB"; waves: boolean; scramble: boolean }>(
    "visual_ascii-monogram",
    ctx.variantConfig
  );

  return (
    <Section id="mentor" className="border-t border-hairline py-16 lg:py-24">
      <Container size="lg">
        <div className="grid grid-cols-1 items-center gap-8 rounded-[var(--radius-2xl,1rem)] border border-hairline-strong bg-card p-6 sm:p-10 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <AsciiMonogramAccent
              label={ctx.brandName}
              subtitle={content.badge}
              charset={asciiVar.charset}
              waves={asciiVar.waves}
              scramble={asciiVar.scramble}
            />
          </div>
          <div className="min-w-0 space-y-3 lg:col-span-7">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className="pro-mono text-[11px] font-bold uppercase tracking-widest"
                style={{ color: "var(--accent-text, var(--accent))" }}
              >
                {content.role}
              </span>
              <span className="text-xs text-mute">· {content.badge}</span>
            </div>
            <h2 className="rt-h text-2xl font-bold tracking-tight text-ink sm:text-3xl">{ctx.mentorName}</h2>
            <p className="pro-measure text-sm leading-relaxed text-mute sm:text-base">{ctx.mentorBio || content.body}</p>
            <SocialRow socialLinks={ctx.socialLinks} />
          </div>
        </div>
      </Container>
    </Section>
  );
}
