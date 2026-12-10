import type { ReactNode } from "react";
import { JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  display: "swap",
});

const jetbrains = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains",
  display: "swap",
});

export function JakartaJetbrainsFont({ children }: { children: ReactNode }) {
  return <div className={`${jakarta.variable} ${jetbrains.variable} pro-font-active`}>{children}</div>;
}
