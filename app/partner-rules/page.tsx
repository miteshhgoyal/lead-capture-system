import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/legal/LegalPage";

export const metadata: Metadata = { title: "Partner rules", description: "What partners of Free Course Link agree to: honest promotion, labelled links, fair handling of leads, and how the revenue share works.", alternates: { canonical: "/partner-rules" } };

export default function PartnerRulesPage() {
  return (
    <LegalPage title="Partner rules" intro="Short rules that protect your followers, your name and the program." updated="January 2027">
      <h2>Always</h2>
      <ul>
        <li><strong>Say it is a partner link.</strong> Put it in the caption, the message or the video, where people will see it.</li>
        <li><strong>Describe the class honestly.</strong> It is a free live class about trading, with time for questions.</li>
        <li><strong>Keep your login to yourself.</strong> You are responsible for what happens in your account.</li>
      </ul>

      <h2>Never</h2>
      <ul>
        <li>Promise or hint at profits, guaranteed returns or a fixed income.</li>
        <li>Buy, scrape or import contact lists, or send bulk and unwanted messages.</li>
        <li>Hide that you may earn from the link.</li>
        <li>Pretend to be Free Course Link, another partner or anyone else.</li>
      </ul>

      <h2>Leads</h2>
      <ul>
        <li>Everyone who signs up on your page is tagged to you.</li>
        <li>The first partner to bring a person keeps them, even if they sign up again through someone else.</li>
        <li>You see every lead in your portal. Phone numbers are partly hidden to protect the people who signed up.</li>
      </ul>

      <h2>Your share</h2>
      <ul>
        <li>Your percentage is set for your account and shown in your portal next to the revenue.</li>
        <li>It is calculated on successful payments from your leads. Refunded payments do not count.</li>
        <li>Examples and calculators on this site are illustrations, not a promise of income.</li>
      </ul>

      <h2>Your page and your channel</h2>
      <ul>
        <li>You need the right to use the name, logo and pictures you give us.</li>
        <li>You can ask us to change your page, and you can disconnect the bot from your own Telegram channel, at any time.</li>
        <li>If we created the channel for you, we own it and you are invited as an admin.</li>
      </ul>

      <h2>If a rule is broken</h2>
      <p>We may pause or close an account that breaks these rules, our <Link href="/terms">Terms of Service</Link> or the rules of a platform we connect to. Not sure whether something is allowed? <Link href="/contact">Ask us first</Link>.</p>
    </LegalPage>
  );
}
