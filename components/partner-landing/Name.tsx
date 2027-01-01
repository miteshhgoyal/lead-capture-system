"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import { LINK_HOST, toSlug } from "./content";

const Ctx = createContext<{ name: string; setName: (n: string) => void }>({ name: "", setName: () => {} });

const KEY = "fcl-name";
/** The name tried on the home page, for the sign-up form. Kept in this tab only, never in the address. */
export function readName(): string {
  try {
    return sessionStorage.getItem(KEY) ?? "";
  } catch {
    return ""; // private mode
  }
}

/** The name typed in the hero runs through the page: the phone, the copy-ready texts and the final call. */
export function NameProvider({ children }: { children: ReactNode }) {
  const [name, set] = useState("");
  const setName = (n: string) => {
    set(n);
    try {
      sessionStorage.setItem(KEY, n.trim());
    } catch {
      /* private mode */
    }
  };
  return <Ctx.Provider value={{ name, setName }}>{children}</Ctx.Provider>;
}
export function useName() {
  const { name, setName } = useContext(Ctx);
  const slug = toSlug(name);
  return { name, setName, slug, link: `${LINK_HOST}/${slug}` };
}
export function MyLink({ className = "" }: { className?: string }) {
  return <span className={`break-all ${className}`}>{useName().link}</span>;
}
