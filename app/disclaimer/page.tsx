import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/legal/LegalPage";
import { DISCLAIMER } from "@/components/partner-landing/content";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = { title: "Risk and earnings", description: "Trading involves risk, our classes are education only, and partner earnings are never guaranteed.", alternates: { canonical: "/disclaimer" } };
export const revalidate = 300;

export default async function DisclaimerPage() {
  const { disclaimer } = await getSettings();
  return (
    <LegalPage title="Risk and earnings" intro="Please read this before you trade, join a class or share a partner link." updated="January 2027">
      <h2>Trading risk</h2>
      <p>{disclaimer}</p>
      <ul>
        <li>You can lose some or all of the money you trade with. Only use money you can afford to lose.</li>
        <li>Past results, charts and examples do not tell you what will happen next.</li>
        <li>You make your own decisions. If you are unsure, speak to a qualified financial adviser.</li>
      </ul>

      <h2>Education, not advice</h2>
      <p>Our pages, classes and Telegram posts are for learning. They are not a recommendation to buy, sell or hold anything, and they do not take your personal situation into account.</p>

      <h2>Partner earnings</h2>
      <p>{DISCLAIMER}</p>
      <p>What a partner earns depends on how many people use the link, how many of them become customers, what they pay and the share set for the account. Some partners may earn nothing.</p>

      <h2>Partner links</h2>
      <p>Creators who share our pages may earn a share of what their followers pay. Our <Link href="/partner-rules">partner rules</Link> require them to say so.</p>
    </LegalPage>
  );
}
