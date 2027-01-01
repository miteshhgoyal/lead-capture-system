"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useEffect, useState } from "react";
import { JOIN_PATH } from "./content";
import { track } from "./track";

/** The button to the sign-up form on the home page: mint on dark sections, blue on light ones. `place` is sent with the click event. */
export function JoinButton({ place, children = "Become a Partner", size = "lg", tone = "blue", className = "" }: { place: string; children?: React.ReactNode; size?: "sm" | "lg"; tone?: "mint" | "blue"; className?: string }) {
  return (
    <Link href={JOIN_PATH} prefetch={false} onClick={() => track("partner_join_click", { place })}
      className={`group relative inline-flex items-center justify-center gap-2 overflow-hidden rounded-full font-semibold transition-[transform,filter] duration-200 ease-out active:scale-[.97] focus-visible:outline-2 focus-visible:outline-offset-3 ${tone === "mint" ? "btn-mint focus-visible:outline-pure-white" : "btn-blue focus-visible:outline-blue-signal"} ${size === "lg" ? "min-h-13 px-7 text-base" : "min-h-11 px-5 text-sm"} ${className}`}>
      {children}
      <ArrowRight aria-hidden="true" className="size-4 transition-transform duration-200 group-hover:translate-x-1" />
    </Link>
  );
}

/** Phones: the button follows at the bottom once the hero button has left the screen, and steps aside at the sign-up form. */
export function StickyJoin() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const seen = new Map<Element, boolean>();
    const io = new IntersectionObserver((es) => {
      for (const e of es) seen.set(e.target, e.isIntersecting);
      setShow(![...seen.values()].some(Boolean));
    });
    document.querySelectorAll("[data-join-mark]").forEach((m) => io.observe(m));
    return () => io.disconnect();
  }, []);
  return (
    <div inert={!show} className={`fixed inset-x-0 bottom-0 z-40 border-t border-stone-border bg-pure-white px-4 pt-3 pb-[max(.75rem,env(safe-area-inset-bottom))] transition-transform duration-300 ease-out motion-reduce:transition-none md:hidden ${show ? "translate-y-0" : "translate-y-full"}`}>
      <JoinButton place="sticky_mobile" className="w-full" />
    </div>
  );
}
