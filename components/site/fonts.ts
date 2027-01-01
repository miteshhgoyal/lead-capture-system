import { Covered_By_Your_Grace, Gloock } from "next/font/google";

/** Type of the public site: a serif for headlines and handwriting for a few words. Everything that is read or used stays in Inter, from the root layout. */
const serif = Gloock({ subsets: ["latin"], weight: "400", variable: "--font-site-serif", display: "swap" });
const hand = Covered_By_Your_Grace({ subsets: ["latin"], weight: "400", variable: "--font-site-hand", display: "swap" });

/** Goes on the outer element of a page. Partner pages and the portal keep their own fonts. */
export const SITE_TYPE = `site-type ${serif.variable} ${hand.variable}`;
