"use client";

import { ArrowRight } from "lucide-react";
import { getArchetypeWidgetBundle } from "@/lib/page-builder/archetype-data";
import { resolveVariant } from "@/lib/page-builder/variants";
import type { SectionProps } from "../../sections/types";
import { Container, CtaButton, Section, initials } from "../../sections/ui";
import { ScrollExpandFrame } from "../visuals/ScrollExpandFrame";
import { ACCENT_TEXT, CARD, Kicker, Monogram, SECTION_Y, SocialRow } from "./_shared";

type MentorProps = SectionProps<"mentor">;

function Bio({ content, ctx, className = "" }: MentorProps & { className?: string }) {
  return <p className={`text-base leading-relaxed text-mute ${className}`.trim()}>{ctx.mentorBio || content.body}</p>;
}

function Name({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <h2 className={`rt-h text-[1.625rem] font-semibold leading-[1.18] tracking-tight text-ink sm:text-[2.125rem] ${className}`.trim()}>
      {children}
    </h2>
  );
}

function Join({ label }: { label: string }) {
  return (
    <CtaButton className="min-h-[46px] px-6 text-sm">
      {label} <ArrowRight className="size-4" aria-hidden="true" />
    </CtaButton>
  );
}

/** Tall initials plate used when the partner has no intro video. */
function Plate({ ctx, role }: { ctx: MentorProps["ctx"]; role: string }) {
  return (
    <div className={`${CARD} flex aspect-[4/3] w-full flex-col justify-between p-7`}>
      <span className="text-xs text-mute">{ctx.brandName}</span>
      <span aria-hidden="true" className="self-center text-6xl font-medium tracking-tight sm:text-7xl" style={ACCENT_TEXT}>
        {initials(ctx.mentorName)}
      </span>
      <span className="border-t border-hairline pt-4 text-sm text-ink">
        {ctx.mentorName} <span className="text-mute">· {role}</span>
      </span>
    </div>
  );
}

/** 1. Profile beside the intro video, or an initials plate without one. */
export function MentorPro1({ content, ctx }: MentorProps) {
  const bundle = getArchetypeWidgetBundle(ctx.archetype);
  const expandVar = resolveVariant<{
    media: "gradient" | "image" | "video";
    radius: "soft" | "sharp" | "pill";
    zoom: boolean;
    sticky: boolean;
  }>("visual_scroll-expand", ctx.variantConfig);

  return (
    <Section id="mentor" className={SECTION_Y}>
      <Container>
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-14">
          <div className="space-y-5 lg:col-span-6">
            <Kicker>{content.badge}</Kicker>
            <Name>{ctx.mentorName}</Name>
            <p className="text-sm font-medium text-ink">{content.role}</p>
            <Bio content={content} ctx={ctx} className="pro-measure" />
            <SocialRow socialLinks={ctx.socialLinks} />
            <Join label={content.ctaLabel} />
          </div>
          <div className="lg:col-span-6">
            {ctx.introVideoUrl ? (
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
                sticky={false}
              />
            ) : (
              <Plate ctx={ctx} role={content.role} />
            )}
          </div>
        </div>
      </Container>
    </Section>
  );
}

/** 2. One horizontal profile card. */
export function MentorPro2({ content, ctx }: MentorProps) {
  return (
    <Section id="mentor" className={`rt-tint ${SECTION_Y}`}>
      <Container size="lg">
        <div className={`${CARD} flex flex-col gap-8 p-7 sm:flex-row sm:p-10`}>
          <Monogram name={ctx.mentorName} className="size-24 text-2xl" />
          <div className="min-w-0 space-y-4">
            <div>
              <div className="text-xs font-semibold uppercase tracking-[0.14em]" style={ACCENT_TEXT}>
                {content.role}
              </div>
              <Name className="mt-2">{ctx.mentorName}</Name>
            </div>
            <Bio content={content} ctx={ctx} />
            <SocialRow socialLinks={ctx.socialLinks} />
            <Join label={content.ctaLabel} />
          </div>
        </div>
      </Container>
    </Section>
  );
}

/** 3. Centred introduction, no card. */
export function MentorPro3({ content, ctx }: MentorProps) {
  return (
    <Section id="mentor" className={SECTION_Y}>
      <Container size="md">
        <div className="mx-auto flex max-w-2xl flex-col items-center gap-5 text-center">
          <Monogram name={ctx.mentorName} className="size-20 text-xl" />
          <div>
            <Name>{ctx.mentorName}</Name>
            <p className="mt-2 text-sm text-mute">
              {content.role} · {content.badge}
            </p>
          </div>
          <Bio content={content} ctx={ctx} />
          <SocialRow socialLinks={ctx.socialLinks} center />
          <Join label={content.ctaLabel} />
        </div>
      </Container>
    </Section>
  );
}

/** 4. Editorial column: large section title, bio set against a rule. */
export function MentorPro4({ content, ctx }: MentorProps) {
  return (
    <Section id="mentor" className={`rt-tint ${SECTION_Y}`}>
      <Container>
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-14">
          <div className="space-y-4 lg:col-span-5">
            <Kicker>{content.badge}</Kicker>
            <Name>{content.title}</Name>
          </div>
          <div className="space-y-6 lg:col-span-7">
            <Bio content={content} ctx={ctx} className="pro-measure text-lg text-ink" />
            <div className="flex flex-wrap items-center justify-between gap-5 border-t border-hairline pt-6">
              <div className="flex items-center gap-4">
                <Monogram name={ctx.mentorName} />
                <div>
                  <div className="text-sm font-semibold text-ink">{ctx.mentorName}</div>
                  <div className="text-xs text-mute">{content.role}</div>
                </div>
              </div>
              <Join label={content.ctaLabel} />
            </div>
            <SocialRow socialLinks={ctx.socialLinks} />
          </div>
        </div>
      </Container>
    </Section>
  );
}
