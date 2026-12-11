import type { ReactNode } from "react";
import { DM_Sans, Instrument_Serif } from "next/font/google";

const instrument = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-instrument",
  display: "swap",
});

const dmSans = DM_Sans({
  subsets: ["latin"],
  variable: "--font-dm-sans",
  display: "swap",
});

export function SerifDmFont({ children }: { children: ReactNode }) {
  return <div className={`${instrument.variable} ${dmSans.variable} pro-font-active`}>{children}</div>;
}
