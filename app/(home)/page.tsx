import type { Metadata } from "next";
import { FAQ } from "@/components/partner-landing/content";
import { PartnerLanding } from "@/components/partner-landing/PartnerLanding";
import "@/components/partner-landing/landing.css";

const title = "FCL Partner Program for Creators";
const description = "Bring your audience, we handle the rest. Share one link; our team builds your page, runs free live classes and sells. You earn a share of what your leads bring in.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/" },
  openGraph: { title, description, url: "/", type: "website", siteName: "Free Course Link" },
  twitter: { card: "summary_large_image", title, description },
};

const faqJsonLd = { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: FAQ.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) };

/**
 * `/` is the Partner Program page; the sign-up form is at /join.
 * It sits in a route group so its share image stays its own and is not inherited by partner pages.
 */
export default function HomePage() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd).replace(/</g, "\\u003c") }} />
      <PartnerLanding />
    </>
  );
}
