"use client";

import { Check } from "lucide-react";
import ScrollStack, { ScrollStackItem } from "@/components/ui/reactbits/ScrollStack";
import { DEAL, EARNING_BARS, OUR_JOB, rupees } from "./content";
import { MyLink } from "./Name";

const LOOK = [
  { who: "Your part", card: "bg-[linear-gradient(135deg,#123073_0%,#071330_62%)] text-pure-white", label: "text-mint", body: "text-stone-muted" },
  { who: "Our part", card: "bg-[linear-gradient(135deg,#3f82ff_0%,#1d5fe0_45%,#123f9e_100%)] text-pure-white", label: "text-pure-white", body: "text-pure-white" },
  { who: "Your reward", card: "bg-[linear-gradient(135deg,#a5f8de_0%,#4be3b6_45%,#25b98d_100%)] text-night", label: "text-night", body: "text-night" },
];

/** The three parts as cards that pile up while scrolling (React Bits "ScrollStack"). Plain sticky cards without JavaScript. */
export function Deal() {
  const first = EARNING_BARS[0];
  const art = [
    <p key="link" className="glass self-center rounded-full px-4 py-4 text-center text-base font-semibold text-mint sm:px-5 sm:py-5 sm:text-2xl"><MyLink /></p>,
    <ul key="jobs" className="grid gap-2.5 sm:grid-cols-2">{OUR_JOB.map((j) => <li key={j.title} className="glass flex items-center gap-2.5 rounded-xl px-3.5 py-3 font-medium max-sm:py-2 max-sm:text-sm"><Check aria-hidden="true" className="size-4 shrink-0 text-mint" />{j.title}</li>)}</ul>,
    <div key="share" className="rounded-3xl border border-pure-white/60 bg-pure-white/45 p-6 shadow-[inset_0_1.5px_0_#fff,0_30px_50px_-24px_rgba(7,70,52,.55)] sm:p-9"><p className="font-display text-[clamp(2.6rem,6vw,4.5rem)] font-medium leading-none tracking-[-.04em] tabular-nums">{rupees(first.share)}</p><p className="mt-3 font-medium">Example only: {first.leads} customers × ₹5,000 × 20%</p></div>,
  ];
  return (
    <ScrollStack useWindowScroll smoothScroll={false} itemDistance={60} itemStackDistance={18} stackPosition="96px" itemScale={0.035} dimAmount={0.16} holdDistance={0} className="mt-12">
      {DEAL.map((d, i) => (
        <ScrollStackItem key={d.title} itemClassName={`!h-auto min-h-[21rem] deal-card !p-7 sm:!p-12 ${LOOK[i].card}`}>
          <div className="grid min-h-[inherit] gap-8 lg:grid-cols-2 lg:items-center lg:gap-14">
            <div>
              <p className={`hand text-[2rem] leading-none ${LOOK[i].label}`}>{LOOK[i].who}</p>
              <h3 className="mt-3 font-display text-[clamp(2.1rem,4.4vw,3.4rem)] font-medium leading-[1.02] tracking-[-.035em]">{d.title}</h3>
              <p className={`mt-4 max-w-md text-lg leading-relaxed ${LOOK[i].body}`}>{d.body}</p>
              <p className={`mt-3 max-w-md font-medium ${LOOK[i].body}`}>{d.detail}</p>
            </div>
            {art[i]}
          </div>
        </ScrollStackItem>
      ))}
    </ScrollStack>
  );
}
