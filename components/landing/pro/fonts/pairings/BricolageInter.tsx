import type { ReactNode } from "react";
import { Bricolage_Grotesque } from "next/font/google";

const bricolage = Bricolage_Grotesque({
  subsets: ["latin"],
  variable: "--font-bricolage",
  display: "swap",
});

export function BricolageInterFont({ children }: { children: ReactNode }) {
  return <div className={`${bricolage.variable} pro-font-active`}>{children}</div>;
}
