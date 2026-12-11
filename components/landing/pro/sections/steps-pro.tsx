"use client";

import { useState } from "react";
import { Check } from "lucide-react";
import { getArchetypeWidgetBundle } from "@/lib/page-builder/archetype-data";
import { resolveVariant } from "@/lib/page-builder/variants";
import type { SectionProps } from "../../sections/types";
import { Container, Section } from "../../sections/ui";
import { OutcomeChecklistDeck } from "../widgets/OutcomeChecklistDeck";
import { SessionAgendaTimeline } from "../widgets/SessionAgendaTimeline";
import { ProBandHeader } from "./_shared";

type StepsProps = SectionProps<"steps">;

/** 1. Interactive outcome checklist paired with numbered sequential steps. */
export function StepsPro1({ content, ctx }: StepsProps) {
  const bundle = getArchetypeWidgetBundle(ctx.archetype);
  const deckVar = resolveVariant<{ mode: "list" | "stack-fall"; accentCheck: boolean }>(
    "widget_outcome-checklist",
    ctx.variantConfig
  );

  return (
    <Section id="how" className="border-t border-hairline py-16 lg:py-24">
      <Container>
        <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-6">
            <ProBandHeader
              index="01"
              showIndex
              align="left"
              eyebrow={content.eyebrow}
              title={content.title}
              subtitle={content.subtitle}
            />
            <ol className="mt-8 border-t border-hairline">
              {content.items.map((item, idx) => (
                <li key={item.title} className="flex gap-5 border-b border-hairline py-5">
                  <span
                    className="pro-mono flex size-8 shrink-0 items-center justify-center rounded-lg text-xs font-bold"
                    style={{ backgroundColor: "var(--accent)", color: "var(--accent-ink)" }}
                  >
                    0{idx + 1}
                  </span>
                  <div className="min-w-0">
                    <h3 className="rt-h text-base font-bold tracking-tight text-ink sm:text-lg">{item.title}</h3>
                    <p className="pro-measure mt-1 text-xs leading-relaxed text-mute sm:text-sm">{item.body}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
          <div className="lg:col-span-6 lg:pt-6">
            <OutcomeChecklistDeck
              items={content.items.map((i) => i.title)}
              eyebrow={bundle.outcomeChecklist.eyebrow}
              heading={bundle.outcomeChecklist.heading}
              doneText={bundle.outcomeChecklist.doneText}
              mode={deckVar.mode}
              accentCheck={deckVar.accentCheck}
            />
          </div>
        </div>
      </Container>
    </Section>
  );
}

/** 2. Horizontal Accent-Rule Timeline Steps. */
export function StepsPro2({ content }: StepsProps) {
  return (
    <Section id="how" className="rt-tint border-t border-hairline py-16 lg:py-24">
      <Container>
        <ProBandHeader index="01" showIndex eyebrow={content.eyebrow} title={content.title} subtitle={content.subtitle} />
        <div className="relative mt-12 grid grid-cols-1 gap-8 md:grid-cols-3 md:gap-6">
          <span
            aria-hidden="true"
            className="pointer-events-none absolute left-0 right-0 top-[4px] hidden h-px bg-accent/60 md:block"
          />
          {content.items.map((item, idx) => (
            <div key={item.title} className="relative pt-8">
              <span aria-hidden="true" className="absolute left-0 top-0 size-2.5 border border-ink bg-accent" />
              <span
                className="pro-mono text-xs font-bold uppercase tracking-widest"
                style={{ color: "var(--accent-text, var(--accent))" }}
              >
                STEP 0{idx + 1}
              </span>
              <h3 className="rt-h mt-2 text-xl font-bold tracking-tight text-ink">{item.title}</h3>
              <p className="pro-measure mt-2 text-sm leading-relaxed text-mute">{item.body}</p>
            </div>
          ))}
        </div>
      </Container>
    </Section>
  );
}

/** 3. Ruled agenda timeline paired with sequential steps overview. */
export function StepsPro3({ content, ctx }: StepsProps) {
  const bundle = getArchetypeWidgetBundle(ctx.archetype);
  const agendaVar = resolveVariant<{ density: "compact" | "spacious"; indexStyle: "badge" | "plain" }>(
    "widget_session-agenda",
    ctx.variantConfig
  );

  return (
    <Section id="how" className="border-t border-hairline py-16 lg:py-24">
      <Container>
        <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <ProBandHeader
              index="01"
              showIndex
              align="left"
              eyebrow={content.eyebrow}
              title={content.title}
              subtitle={content.subtitle}
            />
            <ol className="mt-6 space-y-3 border-t border-hairline pt-5 text-sm text-mute">
              {content.items.map((item, idx) => (
                <li key={item.title} className="flex items-start gap-3">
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
            <SessionAgendaTimeline
              blocks={bundle.agenda}
              density={agendaVar.density}
              indexStyle={agendaVar.indexStyle}
            />
          </div>
        </div>
      </Container>
    </Section>
  );
}

/** 4. Interactive Readiness Ring Steps. */
export function StepsPro4({ content }: StepsProps) {
  const [checked, setChecked] = useState<boolean[]>(() => content.items.map((_, i) => i === 0));
  const doneCount = checked.filter(Boolean).length;
  const pct = content.items.length > 0 ? Math.round((doneCount / content.items.length) * 100) : 100;

  const toggle = (idx: number) => {
    setChecked((prev) => prev.map((v, i) => (i === idx ? !v : v)));
  };

  return (
    <Section id="how" className="rt-tint border-t border-hairline py-16 lg:py-24">
      <Container>
        <ProBandHeader index="01" showIndex eyebrow={content.eyebrow} title={content.title} subtitle={content.subtitle} />

        <div className="mt-12 grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="border-t border-hairline lg:col-span-7">
            {content.items.map((item, idx) => {
              const isDone = Boolean(checked[idx]);
              return (
                <button
                  key={item.title}
                  type="button"
                  onClick={() => toggle(idx)}
                  aria-pressed={isDone}
                  className="flex w-full items-start gap-4 border-b border-hairline py-5 text-left transition-colors hover:bg-card/50"
                >
                  <span
                    className={`mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full border-2 transition-all ${
                      isDone ? "border-up bg-up text-white" : "border-hairline-strong bg-bg text-mute"
                    }`}
                  >
                    {isDone ? <Check className="size-4" strokeWidth={2.5} aria-hidden="true" /> : <span className="pro-mono text-xs">{idx + 1}</span>}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="rt-h text-base font-bold tracking-tight text-ink sm:text-lg">{item.title}</div>
                    <p className="pro-measure mt-1 text-xs leading-relaxed text-mute sm:text-sm">{item.body}</p>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="flex justify-center lg:col-span-5">
            <div
              className="relative grid size-60 place-items-center rounded-full p-5 transition-all duration-500 sm:size-64"
              style={{
                background: `conic-gradient(var(--accent) ${pct}%, var(--hairline) 0)`,
              }}
            >
              <div className="grid size-full place-content-center rounded-full bg-card text-center">
                <span className="pro-mono text-[10px] font-bold uppercase tracking-[0.14em] text-mute">READINESS</span>
                <b className="rt-h mt-1 text-5xl font-bold tabular-nums tracking-tight text-ink">{pct}%</b>
                <span className="mt-1 text-xs font-medium" style={{ color: pct === 100 ? "var(--up)" : "var(--mute)" }}>
                  {pct === 100 ? "All steps reviewed ✓" : "Tap steps to inspect"}
                </span>
              </div>
            </div>
          </div>
        </div>
      </Container>
    </Section>
  );
}
