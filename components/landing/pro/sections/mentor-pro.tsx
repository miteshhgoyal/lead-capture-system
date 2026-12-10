"use client";

import { ArrowRight, ExternalLink } from "lucide-react";
import type { SectionProps } from "../../sections/types";
import { BrandLogo, Container, CtaButton, Section, initials } from "../../sections/ui";
import { AsciiMonogramAccent } from "../visuals/AsciiMonogramAccent";
import { ScrollExpandFrame } from "../visuals/ScrollExpandFrame";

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
          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-hairline bg-bg px-3 text-xs font-medium text-ink transition hover:border-accent"
        >
          {l.label} <ExternalLink className="size-3 text-mute" aria-hidden="true" />
        </a>
      ))}
    </div>
  );
}

/** Mentor profile paired with ScrollExpandFrame intro video/preview & social links. */
export function MentorPro1({ content, ctx }: MentorProps) {
  return (
    <Section id="mentor" className="py-16 lg:py-24">
      <Container>
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="space-y-4 lg:col-span-5">
            <span className="pro-mono inline-block rounded-full border border-hairline bg-card px-3 py-1 text-[11px] font-bold uppercase tracking-wider" style={{ color: "var(--accent-text, var(--accent))" }}>
              {content.badge}
            </span>
            <h2 className="rt-h text-3xl font-bold tracking-tight text-ink sm:text-4xl">{ctx.mentorName}</h2>
            <p className="text-xs font-semibold uppercase tracking-wider text-mute">{content.role}</p>
            <p className="text-sm leading-relaxed text-mute sm:text-base">{ctx.mentorBio || content.body}</p>
            <SocialRow socialLinks={ctx.socialLinks} />
            <div className="pt-2">
              <CtaButton className="min-h-[44px] px-5 py-2.5 text-sm">
                {content.ctaLabel} <ArrowRight className="size-4" aria-hidden="true" />
              </CtaButton>
            </div>
          </div>

          <div className="lg:col-span-7">
            <ScrollExpandFrame
              title={`Learn Live With ${ctx.mentorName}`}
              subtitle={content.title}
              mentorName={ctx.mentorName}
              videoUrl={ctx.introVideoUrl}
            />
          </div>
        </div>
      </Container>
    </Section>
  );
}

/** Clean mentor dossier card without heavy media framing. */
export function MentorPro2({ content, ctx }: MentorProps) {
  return (
    <Section id="mentor" className="rt-tint py-16 lg:py-24">
      <Container size="lg">
        <div className="flex flex-col gap-6 rounded-[var(--radius-3xl,1.5rem)] border border-hairline bg-card p-6 shadow-sm sm:flex-row sm:items-center sm:gap-10 sm:p-10">
          <div className="flex size-24 shrink-0 items-center justify-center rounded-2xl border border-hairline bg-bg-alt text-2xl font-extrabold text-ink">
            {ctx.logoUrl ? <BrandLogo ctx={ctx} className="h-14" /> : initials(ctx.mentorName)}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="pro-mono text-[11px] font-bold uppercase tracking-widest" style={{ color: "var(--accent-text, var(--accent))" }}>
                {content.role}
              </span>
              <span className="text-xs text-mute">· {content.badge}</span>
            </div>
            <h2 className="rt-h mt-1 text-2xl font-bold text-ink sm:text-3xl">{ctx.mentorName}</h2>
            <p className="mt-2 text-sm leading-relaxed text-mute sm:text-base">{ctx.mentorBio || content.body}</p>
            <SocialRow socialLinks={ctx.socialLinks} />
          </div>
        </div>
      </Container>
    </Section>
  );
}

/** Technical/cinema mentor dossier with lazy desktop-only AsciiMonogramAccent emblem. */
export function MentorPro3({ content, ctx }: MentorProps) {
  return (
    <Section id="mentor" className="py-16 lg:py-24">
      <Container size="lg">
        <div className="grid grid-cols-1 items-center gap-8 rounded-[var(--radius-3xl,1.5rem)] border border-hairline bg-card p-6 shadow-sm sm:p-10 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <AsciiMonogramAccent label={ctx.brandName} subtitle={content.badge} />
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
            <h2 className="rt-h text-2xl font-bold text-ink sm:text-3xl">{ctx.mentorName}</h2>
            <p className="text-sm leading-relaxed text-mute sm:text-base">{ctx.mentorBio || content.body}</p>
            <SocialRow socialLinks={ctx.socialLinks} />
          </div>
        </div>
      </Container>
    </Section>
  );
}
