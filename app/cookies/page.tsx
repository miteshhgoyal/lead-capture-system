import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/legal/LegalPage";

export const metadata: Metadata = { title: "Cookies", description: "The few cookies and browser settings Free Course Link uses, and why.", alternates: { canonical: "/cookies" } };

const ROWS = [
  ["fogm_partner", "Cookie", "Keeps a partner signed in", "7 days, or until you sign out"],
  ["fogm_admin", "Cookie", "Keeps our staff signed in", "24 hours, or until they sign out"],
  ["fogm-theme", "Browser storage", "Remembers light or dark mode", "Until you clear it"],
  ["fcl-name", "Browser storage", "Carries the name you try on the home page to the sign-up form", "Until you close the tab"],
  ["fcl-signup-channel", "Browser storage", "Lets you finish a partner sign-up after a reload", "Until you close the tab"],
  ["Portal view settings", "Browser storage", "Remembers table spacing, saved views and hidden cards in the portal", "Until you clear them"],
];

export default function CookiesPage() {
  return (
    <LegalPage title="Cookies" intro="We use cookies to keep people signed in. You can read our pages and join a class without one." updated="January 2027">
      <h2>What we store</h2>
      <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Cookies and browser storage we use">
        <table className="w-full min-w-[36rem] text-left text-[15px] leading-snug">
          <thead><tr className="border-b border-stone-muted text-ink-black">{["Name", "Type", "Why", "How long"].map((h) => <th key={h} className="py-3 pr-5 font-semibold">{h}</th>)}</tr></thead>
          <tbody>{ROWS.map(([name, ...rest]) => <tr key={name} className="border-b border-stone-border align-top"><th scope="row" className="py-3.5 pr-5 font-medium text-ink-black">{name}</th>{rest.map((c) => <td key={c} className="py-3.5 pr-5">{c}</td>)}</tr>)}</tbody>
        </table>
      </div>

      <h2>Advertising and analytics</h2>
      <p>We do not load advertising or analytics cookies on this site today. If that changes, we will update this page first.</p>

      <h2>Other websites</h2>
      <p>Links on our pages can take you to Telegram, WhatsApp, Instagram and other services. They set their own cookies under their own policies.</p>

      <h2>Your choice</h2>
      <p>You can delete or block cookies in your browser settings. Partners will then need to sign in again. For everything else we hold, see the <Link href="/privacy">privacy policy</Link>.</p>
    </LegalPage>
  );
}
