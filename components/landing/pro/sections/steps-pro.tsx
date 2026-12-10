"use client";

import type { SectionProps } from "../../sections/types";
import { Container, Section, SectionHeader } from "../../sections/ui";
import { OutcomeChecklistDeck } from "../widgets/OutcomeChecklistDeck";
import { SessionAgendaTimeline } from "../widgets/SessionAgendaTimeline";

type StepsProps = SectionProps<"steps">;

/** Interactive outcome checklist paired with numbered session steps. */
export function StepsPro1({ content }: StepsProps) {
  return (
    <Section id="how" className="py-16 lg:py-24">
      <Container>
        <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-6">
            <SectionHeader align="left" eyebrow={content.eyebrow} title={content.title} subtitle={content.subtitle} />
            <ol className="mt-8 space-y-4">
              {content.items.map((item, idx) => (
                <li key={item.title} className="flex gap-4 rounded-[var(--radius-xl,0.75rem)] border border-hairline bg-card p-4">
                  <span
                    className="pro-mono flex size-8 shrink-0 items-center justify-center rounded-lg text-xs font-bold"
                    style={{ backgroundColor: "var(--accent)", color: "var(--accent-ink)" }}
                  >
                    0{idx + 1}
                  </span>
                  <div className="min-w-0">
                    <h3 className="rt-h text-base font-bold text-ink">{item.title}</h3>
                    <p className="mt-1 text-xs leading-relaxed text-mute sm:text-sm">{item.body}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
          <div className="lg:col-span-6 lg:pt-6">
            <OutcomeChecklistDeck items={content.items.map((i) => i.title)} />
          </div>
        </div>
      </Container>
    </Section>
  );
}

/** Quiet editorial numbered grid for minimal/editorial styles. */
export function StepsPro2({ content }: StepsProps) {
  return (
    <Section id="how" className="rt-tint py-16 lg:py-24">
      <Container>
        <SectionHeader eyebrow={content.eyebrow} title={content.title} subtitle={content.subtitle} />
        <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3">
          {content.items.map((item, idx) => (
            <div key={item.title} className="flex flex-col justify-between border-t-2 border-accent pt-5">
              <div>
                <span className="pro-mono text-xs font-bold uppercase tracking-widest" style={{ color: "var(--accent-text, var(--accent))" }}>
                  STEP 0{idx + 1}
                </span>
                <h3 className="rt-h mt-2 text-xl font-bold text-ink">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-mute">{item.body}</p>
              </div>
            </div>
          ))}
        </div>
      </Container>
    </Section>
  );
}

/** Ruled session agenda timeline paired with step flow overview. */
export function StepsPro3({ content }: StepsProps) {
  return (
    <Section id="how" className="py-16 lg:py-24">
      <Container>
        <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <SectionHeader align="left" eyebrow={content.eyebrow} title={content.title} subtitle={content.subtitle} />
            <ol className="mt-6 space-y-3 text-sm text-mute">
              {content.items.map((item, idx) => (
                <li key={item.title} className="flex items-start gap-2.5">
                  <span
                    className="pro-mono mt-0.5 text-xs font-bold"
                    style={{ color: "var(--accent-text, var(--accent))" }}
                  >
                    0{idx + 1}
                  </span>
                  <span>
                    <strong className="text-ink">{item.title}:</strong> {item.body}
                  </span>
                </li>
              ))}
            </ol>
          </div>
          <div className="lg:col-span-7">
            <SessionAgendaTimeline />
          </div>
        </div>
      </Container>
    </Section>
  );
}
