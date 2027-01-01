import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/legal/LegalPage";

export const metadata: Metadata = { title: "About", description: "Free Course Link runs the page, the classes and the sales for creators who teach or talk about trading.", alternates: { canonical: "/about" } };

export default function AboutPage() {
  return (
    <LegalPage title="We do the work behind the link" intro="Free Course Link helps creators turn an audience that trusts them into an income, without building a business around it.">
      <h2>What we do</h2>
      <p>A creator shares one link. Behind it, our team builds and hosts their page, collects the sign-ups, teaches free live classes, keeps their Telegram channel active, and handles questions, sales and payments.</p>
      <p>When someone who came through that link becomes a paying customer, the creator earns a share of that revenue.</p>

      <h2>Who it is for</h2>
      <ul>
        <li><strong>Creators and communities</strong> whose followers ask where to start with trading.</li>
        <li><strong>Learners</strong> who want a free live class before they decide on anything else.</li>
      </ul>

      <h2>How we work</h2>
      <ul>
        <li><strong>No promises of profit.</strong> Trading carries risk, and we say so. Read our <Link href="/disclaimer">risk and earnings page</Link>.</li>
        <li><strong>Partner links are labelled.</strong> Partners must say that their link is a partner link. That is one of our <Link href="/partner-rules">partner rules</Link>.</li>
        <li><strong>Contact details are protected.</strong> Partners see every lead, with phone numbers partly hidden. See the <Link href="/privacy">privacy policy</Link>.</li>
      </ul>

      <h2>Work with us</h2>
      <p><Link href="/join">Become a partner</Link>, or <Link href="/contact">get in touch</Link>.</p>
    </LegalPage>
  );
}
