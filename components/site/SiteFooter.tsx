import Link from "next/link";
import { SiteLogo } from "@/components/ui/SiteLogo";
import { FOOTER } from "./links";

export function SiteFooter({ className = "" }: { className?: string }) {
  return (
    <footer className={`bg-night text-stone-muted ${className}`}>
      <div className="mx-auto max-w-6xl border-t border-pure-white/15 px-5 py-14 sm:px-8">
        <div className="grid gap-12 lg:grid-cols-[1fr_2fr]">
          <div><SiteLogo forceDark className="h-9" /><p className="mt-5 max-w-xs leading-relaxed">You bring the audience. We run the page, the classes and the sales.</p></div>
          <nav aria-label="Footer" className="grid grid-cols-2 gap-8 sm:grid-cols-4">
            {FOOTER.map((c) => <div key={c.title}><h2 className="text-sm font-semibold text-pure-white">{c.title}</h2><ul className="mt-2">{c.links.map(([h, l]) => <li key={h}><Link href={h} prefetch={false} className="inline-flex min-h-11 items-center text-[15px] transition-colors hover:text-mint">{l}</Link></li>)}</ul></div>)}
          </nav>
        </div>
        <p className="mt-12 max-w-3xl border-t border-pure-white/15 pt-6 text-sm leading-relaxed">Trading involves a significant risk of loss and is not suitable for everyone. Free Course Link shares education, not investment advice, and promises no returns or income.</p>
      </div>
    </footer>
  );
}
