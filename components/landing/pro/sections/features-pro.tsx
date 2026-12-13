"use client";

import { useState } from "react";
import { Icon } from "@/components/ui/icons";
import { Reveal } from "../../motion/Reveal";
import type { SectionProps } from "../../sections/types";
import { Container, Section } from "../../sections/ui";
import { ACCENT_TEXT, CARD, ProBandHeader, SECTION_Y } from "./_shared";

type FeaturesProps = SectionProps<"features">;
type Item = FeaturesProps["content"]["items"][number];

function Mark({ item }: { item: Item }) {
  return (
    <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-accent/10 text-accent">
      <Icon name={item.icon} className="size-5" aria-hidden="true" />
    </span>
  );
}

function Title({ children, className = "text-base" }: { children: React.ReactNode; className?: string }) {
  return <h3 className={`rt-h font-semibold tracking-tight text-ink ${className}`}>{children}</h3>;
}

/** 1. Heading column with a 2x2 lattice. */
export function FeaturesPro1({ content }: FeaturesProps) {
  return (
    <Section id="learn" className={`rt-tint ${SECTION_Y}`}>
      <Container>
        <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12 lg:gap-14">
          <ProBandHeader align="left" className="lg:col-span-4" eyebrow={content.eyebrow} title={content.title} subtitle={content.subtitle} />
          <div className="pro-lattice grid-cols-1 sm:grid-cols-2 lg:col-span-8">
            {content.items.map((item) => (
              <div key={item.title} className="pro-lattice-cell p-6 sm:p-7">
                <Mark item={item} />
                <div className="mt-5">
                  <Title>{item.title}</Title>
                  <p className="mt-2 text-sm leading-relaxed text-mute">{item.body}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </Container>
    </Section>
  );
}

/** 2. Sticky heading with ruled rows. */
export function FeaturesPro2({ content }: FeaturesProps) {
  return (
    <Section id="learn" className={SECTION_Y}>
      <Container>
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-14">
          <div className="lg:col-span-5">
            <ProBandHeader align="left" className="lg:sticky lg:top-24" eyebrow={content.eyebrow} title={content.title} subtitle={content.subtitle} />
          </div>
          <ul className="border-t border-hairline lg:col-span-7">
            {content.items.map((item, i) => (
              <Reveal as="li" key={item.title} index={i} className="flex gap-5 border-b border-hairline py-6">
                <Mark item={item} />
                <div>
                  <Title className="text-lg">{item.title}</Title>
                  <p className="pro-measure mt-1.5 text-sm leading-relaxed text-mute">{item.body}</p>
                </div>
              </Reveal>
            ))}
          </ul>
        </div>
      </Container>
    </Section>
  );
}

/** 3. Topic tabs with one detail panel. */
export function FeaturesPro3({ content }: FeaturesProps) {
  const [selected, setSelected] = useState(0);
  const active = content.items[selected] ?? content.items[0];

  return (
    <Section id="learn" className={`rt-tint ${SECTION_Y}`}>
      <Container size="lg">
        <ProBandHeader align="center" eyebrow={content.eyebrow} title={content.title} subtitle={content.subtitle} />
        <div className="mt-10 flex flex-wrap justify-center gap-2">
          {content.items.map((item, i) => (
            <button
              key={item.title}
              type="button"
              aria-pressed={i === selected}
              onClick={() => setSelected(i)}
              className={`min-h-[44px] rounded-full border px-4 text-sm font-medium transition-colors ${
                i === selected ? "border-ink bg-ink text-bg" : "border-hairline bg-card text-mute hover:text-ink"
              }`}
            >
              {item.title}
            </button>
          ))}
        </div>
        {active ? (
          <div className={`${CARD} mx-auto mt-6 flex max-w-3xl flex-col gap-5 p-7 sm:flex-row sm:p-10`} aria-live="polite">
            <Mark item={active} />
            <div>
              <Title className="text-xl sm:text-2xl">{active.title}</Title>
              <p className="mt-3 text-base leading-relaxed text-mute">{active.body}</p>
            </div>
          </div>
        ) : null}
      </Container>
    </Section>
  );
}

/** 4. Curriculum index: numbered list with a sticky inspector. */
export function FeaturesPro4({ content }: FeaturesProps) {
  const [selected, setSelected] = useState(0);
  const active = content.items[selected] ?? content.items[0];

  return (
    <Section id="learn" className={SECTION_Y}>
      <Container>
        <ProBandHeader eyebrow={content.eyebrow} title={content.title} subtitle={content.subtitle} />
        <div className="mt-12 grid grid-cols-1 items-start gap-8 lg:grid-cols-12 lg:gap-14">
          <div className="border-t border-hairline lg:col-span-7">
            {content.items.map((item, i) => (
              <button
                key={item.title}
                type="button"
                onClick={() => setSelected(i)}
                onMouseEnter={() => setSelected(i)}
                aria-pressed={i === selected}
                className="flex w-full items-baseline gap-5 border-b border-hairline py-5 text-left"
              >
                <span className="w-6 shrink-0 text-sm font-medium tabular-nums" style={i === selected ? ACCENT_TEXT : undefined}>
                  0{i + 1}
                </span>
                <span className={`rt-h text-lg font-semibold tracking-tight transition-colors sm:text-xl ${i === selected ? "text-ink" : "text-mute"}`}>
                  {item.title}
                </span>
              </button>
            ))}
          </div>
          {active ? (
            <div className={`${CARD} p-7 lg:sticky lg:top-24 lg:col-span-5`} aria-live="polite">
              <Mark item={active} />
              <Title className="mt-6 text-xl">{active.title}</Title>
              <p className="mt-3 text-sm leading-relaxed text-mute sm:text-base">{active.body}</p>
            </div>
          ) : null}
        </div>
      </Container>
    </Section>
  );
}

/** 5. Offset bento: wide and narrow cards alternate. */
export function FeaturesPro5({ content }: FeaturesProps) {
  return (
    <Section id="learn" className={`rt-tint ${SECTION_Y}`}>
      <Container>
        <ProBandHeader eyebrow={content.eyebrow} title={content.title} subtitle={content.subtitle} />
        <div className="mt-12 grid grid-cols-1 gap-4 md:grid-cols-12">
          {content.items.map((item, i) => {
            const wide = i % 4 === 0 || i % 4 === 3;
            return (
              <Reveal key={item.title} index={i} className={`${CARD} flex min-h-[12rem] flex-col justify-between gap-8 p-7 ${wide ? "md:col-span-7" : "md:col-span-5"}`}>
                <Mark item={item} />
                <div>
                  <Title className="text-lg">{item.title}</Title>
                  <p className="pro-measure mt-2 text-sm leading-relaxed text-mute">{item.body}</p>
                </div>
              </Reveal>
            );
          })}
        </div>
      </Container>
    </Section>
  );
}

/** 6. Columns under a single ink rule. */
export function FeaturesPro6({ content }: FeaturesProps) {
  return (
    <Section id="learn" className={SECTION_Y}>
      <Container>
        <ProBandHeader align="left" eyebrow={content.eyebrow} title={content.title} subtitle={content.subtitle} />
        <div className="mt-12 grid grid-cols-1 gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
          {content.items.map((item, i) => (
            <Reveal key={item.title} index={i} className="border-t border-ink/30 pt-5">
              <Icon name={item.icon} className="size-5 text-accent" aria-hidden="true" />
              <Title className="mt-6">{item.title}</Title>
              <p className="mt-2 text-sm leading-relaxed text-mute">{item.body}</p>
            </Reveal>
          ))}
        </div>
      </Container>
    </Section>
  );
}
