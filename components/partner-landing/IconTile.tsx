import type { LucideIcon } from "lucide-react";

/** A small raised key with an icon on it. */
export function IconTile({ icon: Icon, mint = false, size = "md" }: { icon: LucideIcon; mint?: boolean; size?: "sm" | "md" }) {
  return <span aria-hidden="true" className={`tile ${mint ? "tile-mint" : ""} ${size === "sm" ? "size-10 rounded-xl" : "size-13 rounded-2xl"}`}><Icon className={size === "sm" ? "size-5" : "size-6"} strokeWidth={2} /></span>;
}
