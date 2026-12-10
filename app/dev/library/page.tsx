import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { FontPairingShell } from "@/components/landing/pro/fonts/FontPairingShell";
import { ProLibraryPreview } from "@/components/landing/dev/ProLibraryPreview";
import { findStyleSpec, PRO_STYLES } from "@/lib/page-builder/styles";

export const metadata: Metadata = {
  title: "Pro Component Library (dev)",
  robots: { index: false, follow: false },
};

/** Development-only gallery of Pro styles, backdrops, registry metadata, and compatibility checks. Returns 404 in production. */
export default async function ProLibraryDevPage(props: {
  searchParams: Promise<{ style?: string }>;
}) {
  if (process.env.NODE_ENV === "production") notFound();
  const sp = await props.searchParams;
  const activeStyle = findStyleSpec(sp.style) ?? PRO_STYLES[0];

  return (
    <FontPairingShell pairing={activeStyle.fontPairing}>
      <ProLibraryPreview initialStyleId={activeStyle.id} />
    </FontPairingShell>
  );
}
