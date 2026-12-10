import type { ReactNode } from "react";
import { Fraunces, Plus_Jakarta_Sans } from "next/font/google";

const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
  display: "swap",
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  display: "swap",
});

export function FrauncesJakartaFont({ children }: { children: ReactNode }) {
  return <div className={`${fraunces.variable} ${jakarta.variable} pro-font-active`}>{children}</div>;
}
