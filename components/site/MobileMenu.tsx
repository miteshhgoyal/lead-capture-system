"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { JOIN_HREF, LOGIN_HREF, NAV } from "./links";

/** Phones and tablets: the header links in a panel under the bar. Closes on a tap, Escape or a click outside. */
export function MobileMenu() {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); button.current?.focus(); } };
    const away = (e: PointerEvent) => { if (!root.current?.contains(e.target as Node)) setOpen(false); };
    addEventListener("keydown", key);
    addEventListener("pointerdown", away);
    return () => { removeEventListener("keydown", key); removeEventListener("pointerdown", away); };
  }, [open]);
  return (
    <div ref={root} className="lg:hidden">
      <button ref={button} type="button" aria-expanded={open} aria-controls="site-menu" aria-label={open ? "Close menu" : "Open menu"} onClick={() => setOpen(!open)} className="grid size-11 place-items-center rounded-full border border-pure-white/25 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mint">
        <span aria-hidden="true" className="relative block h-3 w-5"><i className={`absolute inset-x-0 top-0 h-0.5 bg-pure-white transition-transform duration-300 ${open ? "translate-y-[5px] rotate-45" : ""}`} /><i className={`absolute inset-x-0 bottom-0 h-0.5 bg-pure-white transition-transform duration-300 ${open ? "-translate-y-[5px] -rotate-45" : ""}`} /></span>
      </button>
      <nav id="site-menu" aria-label="Menu" inert={!open} className={`absolute inset-x-0 top-full border-b border-pure-white/10 bg-night px-5 pb-6 pt-2 transition-[opacity,transform,visibility] duration-200 sm:px-8 ${open ? "visible" : "invisible -translate-y-2 opacity-0"}`}>
        {[...NAV, [LOGIN_HREF, "Sign in"] as const, [JOIN_HREF, "Become a Partner"] as const].map(([h, l]) => <Link key={h} href={h} prefetch={false} onClick={() => setOpen(false)} className={`flex min-h-13 items-center border-b border-pure-white/10 font-display text-xl font-medium last:border-0 ${h === JOIN_HREF ? "text-mint" : "text-pure-white"}`}>{l}</Link>)}
      </nav>
    </div>
  );
}
