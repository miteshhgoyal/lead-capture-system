import "./site.css";
import Link from "next/link";
import { JoinButton } from "@/components/partner-landing/Cta";
import { SiteLogo } from "@/components/ui/SiteLogo";
import { LOGIN_HREF, NAV } from "./links";
import { MobileMenu } from "./MobileMenu";

/** `joining`: on the sign-up page, where the button to it is left out. */
export function SiteHeader({ joining = false }: { joining?: boolean }) {
  return (
    <header className="sticky top-0 z-50 border-b border-pure-white/10 bg-night text-pure-white">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-5 sm:px-8">
        <Link href="/" prefetch={false} aria-label="Free Course Link home" className="inline-flex min-h-11 items-center"><SiteLogo forceDark className="h-8" /></Link>
        <nav aria-label="Main" className="hidden gap-7 text-sm font-medium text-stone-muted lg:flex">{NAV.map(([h, l]) => <Link key={h} href={h} prefetch={false} className="py-3 transition-colors hover:text-pure-white">{l}</Link>)}</nav>
        <div className="flex items-center gap-4">
          <Link href={LOGIN_HREF} prefetch={false} className="inline-flex min-h-11 items-center text-sm font-medium text-stone-muted transition-colors hover:text-pure-white max-lg:hidden">Sign in</Link>
          {!joining && <JoinButton place="header" size="sm" tone="mint" className="max-sm:hidden" />}
          <MobileMenu />
        </div>
      </div>
    </header>
  );
}
