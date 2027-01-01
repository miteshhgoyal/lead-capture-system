"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { INFO_PAGES } from "@/components/site/links";

export function InfoNav() {
  const path = usePathname();
  return (
    <nav aria-label="Information pages" className="self-start max-lg:-mx-5 max-lg:overflow-x-auto max-lg:px-5 lg:sticky lg:top-24">
      <ul className="flex gap-1 max-lg:w-max lg:flex-col">
        {INFO_PAGES.map(([h, l]) => <li key={h}><Link href={h} prefetch={false} aria-current={path === h ? "page" : undefined} className={`flex min-h-11 items-center whitespace-nowrap rounded-xl px-4 text-[15px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-blue-signal ${path === h ? "bg-blue-wash text-blue-edge" : "text-warm-gray hover:bg-stone-canvas hover:text-ink-black"}`}>{l}</Link></li>)}
      </ul>
    </nav>
  );
}
