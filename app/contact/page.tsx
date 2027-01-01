import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/legal/LegalPage";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = { title: "Contact", description: "How to reach Free Course Link about classes, partnerships and your data.", alternates: { canonical: "/contact" } };
export const revalidate = 300;

const web = (u?: string) => (u && /^https?:\/\//i.test(u) ? u : "");

/** The ways to reach us come from Admin > Settings > Public contact details; empty ones are left out. */
export default async function ContactPage() {
  const s = await getSettings();
  const ways = [
    s.contactEmail && { label: "Email", text: s.contactEmail, href: `mailto:${s.contactEmail}` },
    s.contactPhone && { label: "Phone", text: s.contactPhone, href: `tel:${s.contactPhone.replace(/[^\d+]/g, "")}` },
    web(s.defaultWhatsappLink) && { label: "WhatsApp", text: "Open WhatsApp", href: s.defaultWhatsappLink! },
    web(s.defaultTelegramLink) && { label: "Telegram", text: s.defaultTelegramLink.replace(/^https?:\/\//, ""), href: s.defaultTelegramLink },
  ].filter((w) => !!w);
  return (
    <LegalPage title="Talk to us" intro="Questions about a class, the Partner Program or your data.">
      <div className="grid gap-3 sm:grid-cols-2">
        {ways.map((w) => <p key={w.label} className="lift rounded-2xl p-6"><span className="block text-sm font-semibold text-ink-black">{w.label}</span><a href={w.href} {...(w.href.startsWith("http") ? { target: "_blank", rel: "noopener" } : {})} className="mt-1 inline-flex min-h-11 items-center break-all text-lg">{w.text}</a></p>)}
      </div>
      {s.contactAddress && <><h2>Company</h2><p className="whitespace-pre-line">{s.contactAddress}</p></>}

      <h2>Partners</h2>
      <p>Your leads, revenue and Telegram setup are in your <Link href="/partner/login">partner portal</Link>. Not a partner yet? <Link href="/join">Create your page</Link>.</p>

      <h2>Data requests</h2>
      <p>To see, correct or delete what we hold about you, send us the phone number or email you signed up with. For Instagram or Facebook data, include your username so we can find your records. The steps are on our <Link href="/data-deletion">data deletion page</Link>.</p>
    </LegalPage>
  );
}
