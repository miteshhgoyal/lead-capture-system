"use client";

import { Check } from "lucide-react";
import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { EXAMPLE_POINTS, LINK_HOST, toSlug } from "@/components/partner-landing/content";
import { JoinBackground } from "@/components/partner-landing/LitBackground";
import { readName } from "@/components/partner-landing/Name";
import { Candles, Phone } from "@/components/partner-landing/Phone";
import TiltedCard from "@/components/ui/reactbits/TiltedCard";
import { PROFILE_IMAGE } from "@/lib/logo-style";
import { getReadableTextColor } from "@/lib/theme-utils";
import { PartnerSignupForm, type SignupDraft } from "./PartnerSignupForm";

const START: SignupDraft = { name: "", slug: "", tagline: "", logoUrl: "", logoStyle: "logo", primaryColor: "#3b36e0", pageStyle: "full", colorMode: "auto", hasChannel: false, step: 0 };
const quiet = () => () => {};

/** The page being made. It follows every change in the form. */
function Preview({ d }: { d: SignupDraft }) {
  const dark = d.colorMode === "dark", name = d.name.trim() || "Your name", brand = { background: d.primaryColor, color: getReadableTextColor(d.primaryColor) };
  const line = dark ? "#34466b" : "#d5dff0", full = d.pageStyle === "full";
  return (
    <Phone url={`${LINK_HOST}/${d.slug || toSlug(d.name)}`} label={`Live preview of the page for ${name}`}>
      <div className="h-full p-5 transition-colors duration-500" style={{ background: dark ? "#0b1732" : "#ffffff", color: dark ? "#ffffff" : "#0f1f3d" }}>
        <div className="flex items-center gap-2.5">
          {d.logoUrl ? (
            <img src={d.logoUrl} alt="" className={d.logoStyle === "profile" ? `size-10 ${PROFILE_IMAGE}` : "size-10 rounded-lg bg-pure-white object-contain p-0.5"} />
          ) : <span className="grid size-10 place-items-center rounded-xl font-display text-lg font-medium transition-colors duration-500" style={brand}>{name[0].toUpperCase()}</span>}
          <span className="truncate text-sm font-semibold">{name}</span>
        </div>
        <p className="mt-4 line-clamp-3 break-words font-display text-[21px] font-medium leading-[1.1] tracking-tight">{d.tagline.trim() || "Learn Structured Chart Reading & Risk Control Live"}</p>
        {/* The minimal page has only the headline and the form. */}
        <div className={`grid transition-[grid-template-rows,opacity] duration-500 ${full ? "grid-rows-[1fr]" : "grid-rows-[0fr] opacity-0"}`}><div className="overflow-hidden">
          <div className="mt-3.5 rounded-2xl p-2.5" style={{ background: dark ? "#142449" : "#eef4ff" }}><Candles up={d.primaryColor} down={dark ? "#586883" : "#c8d5ec"} className="h-12 w-full" /></div>
          <ul className="mt-3 space-y-1 text-[12px] opacity-80">{EXAMPLE_POINTS.slice(0, 3).map((p) => <li key={p} className="flex items-center gap-2"><i className="size-1.5 rounded-full" style={{ background: d.primaryColor }} />{p}</li>)}</ul>
        </div></div>
        <p className="mt-4 text-[12px] font-semibold">Reserve Your Free Seat</p>
        {[0, 1].map((i) => <div key={i} className="mt-2 h-9 rounded-lg border" style={{ borderColor: line }} />)}
        <div className="mt-2 grid h-10 place-items-center rounded-lg text-[13px] font-semibold transition-colors duration-500" style={brand}>Join free</div>
      </div>
    </Phone>
  );
}

/** Phones: the full preview is below the form, so a small live strip sits above it. */
function MiniPreview({ d }: { d: SignupDraft }) {
  const name = d.name.trim() || "Your name";
  return (
    <div aria-hidden="true" className="float-card mt-6 flex items-center gap-3 rounded-2xl p-3 lg:hidden">
      {d.logoUrl ? (
        <img src={d.logoUrl} alt="" className={d.logoStyle === "profile" ? `size-11 ${PROFILE_IMAGE}` : "size-11 rounded-xl bg-pure-white object-contain p-0.5"} />
      ) : <span className="grid size-11 shrink-0 place-items-center rounded-xl font-display text-xl font-medium transition-colors duration-500" style={{ background: d.primaryColor, color: getReadableTextColor(d.primaryColor) }}>{name[0].toUpperCase()}</span>}
      <span className="min-w-0"><span className="block truncate font-semibold">{name}</span><span className="block truncate text-sm text-mint">{LINK_HOST}/{d.slug || toSlug(d.name) || "yourname"}</span></span>
    </div>
  );
}

export function JoinExperience() {
  const [draft, setDraft] = useState(START);
  const suggested = useSyncExternalStore(quiet, readName, () => "");
  const ready = [
    { label: "Your name", done: draft.name.trim().length > 1 },
    { label: "Telegram channel", done: draft.hasChannel },
    { label: "Your link", done: draft.step > 1 && draft.slug.length > 1 },
    { label: "Your look", done: draft.step > 2 },
  ];
  return (
    <main className="night relative flex-1">
      <JoinBackground />
      <div className="relative mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)] items-start gap-10 px-4 pb-20 pt-10 sm:px-8 lg:grid-cols-[1.1fr_.9fr] lg:gap-16 lg:pt-14">
        <div>
          <h1 className="font-display text-[clamp(2.2rem,5vw,3.6rem)] font-medium leading-[1.02] tracking-[-.04em]">Build your page. <span className="hand mt-2 block text-mint">Watch it happen.</span></h1>
          <p className="mt-4 text-stone-muted">Free to join. Your page goes live when you finish.</p>
          <MiniPreview d={draft} />
          <div className="glass mt-7 rounded-[34px] max-lg:mt-3 p-2 text-ink-black sm:p-2.5"><PartnerSignupForm key={suggested} suggestedName={suggested} onDraft={setDraft} bare /></div>
          <p className="mt-5 text-sm text-stone-muted">By joining you agree to the <Link href="/terms" prefetch={false} className="underline underline-offset-4 hover:text-pure-white">Terms</Link> and the <Link href="/partner-rules" prefetch={false} className="underline underline-offset-4 hover:text-pure-white">Partner rules</Link>.</p>
        </div>
        <aside aria-label="Live preview" className="max-lg:order-last lg:sticky lg:top-24">
          <TiltedCard containerWidth="272px" containerHeight="560px" imageWidth="272px" imageHeight="560px" radius={40} rotateAmplitude={10} scaleOnHover={1.02} glare={0.5} showTooltip={false} trackWindow className="mx-auto"><Preview d={draft} /></TiltedCard>
          <ul className="mx-auto mt-6 flex max-w-sm flex-wrap justify-center gap-2">
            {ready.map((r) => <li key={r.label} className={`inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3 text-[13px] font-medium transition-colors duration-500 ${r.done ? "border-mint/60 bg-mint/15 text-mint" : "border-pure-white/20 text-stone-muted"}`}>{r.done && <Check aria-hidden="true" className="size-3.5" />}{r.label}<span className="sr-only">{r.done ? ": done" : ": to do"}</span></li>)}
          </ul>
        </aside>
      </div>
    </main>
  );
}
