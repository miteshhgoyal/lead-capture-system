import type { ReactNode } from "react";
import { Syne } from "next/font/google";

const syne = Syne({
  subsets: ["latin"],
  variable: "--font-syne",
  display: "swap",
});

export function SyneInterFont({ children }: { children: ReactNode }) {
  return <div className={`${syne.variable} pro-font-active`}>{children}</div>;
}
