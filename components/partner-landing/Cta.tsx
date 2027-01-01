"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { JOIN_PATH } from "./content";
import { track } from "./track";

/** The amber button to the existing join form. `place` is sent with the click event. */
export function JoinButton({ place, children = "Become a Partner", size = "lg", className = "" }: { place: string; children?: React.ReactNode; size?: "sm" | "lg"; className?: string }) {
  return (
    <Link href={JOIN_PATH} prefetch={false} onClick={() => track("partner_join_click", { place })}
      className={`group inline-flex items-center justify-center gap-2 rounded-full bg-gold font-semibold text-ink-black transition-[transform,background-color,box-shadow] duration-200 ease-out hover:bg-[#ffc45a] hover:shadow-[0_10px_30px_-10px_rgba(242,179,61,.9)] active:scale-[.97] focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-blue-signal ${size === "lg" ? "min-h-13 px-7 text-base" : "min-h-11 px-5 text-sm"} ${className}`}>
      {children}
      <ArrowRight aria-hidden="true" className="size-4 transition-transform duration-200 group-hover:translate-x-1" />
    </Link>
  );
}

/** Phones: the button follows at the bottom once the hero button has left the screen, and steps aside at the last one. */
export function StickyJoin() {
  const [show, setShow] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const seen = new Map<Element, boolean>();
    const marks = document.querySelectorAll("[data-join-mark]");
    const io = new IntersectionObserver((es) => {
      for (const e of es) seen.set(e.target, e.isIntersecting);
      setShow(![...seen.values()].some(Boolean));
    });
    marks.forEach((m) => io.observe(m));
    return () => io.disconnect();
  }, []);
  return (
    <div ref={ref} inert={!show} className={`fixed inset-x-0 bottom-0 z-40 border-t border-stone-border bg-pure-white/95 px-4 pt-3 pb-[max(.75rem,env(safe-area-inset-bottom))] transition-transform duration-300 ease-out motion-reduce:transition-none md:hidden ${show ? "translate-y-0" : "translate-y-full"}`}>
      <JoinButton place="sticky_mobile" className="w-full" />
    </div>
  );
}
