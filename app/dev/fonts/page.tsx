import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { FontPairingShell } from "@/components/landing/pro/fonts/FontPairingShell";
import { FONT_PAIRINGS } from "@/lib/page-builder/styles";

export const metadata: Metadata = {
  title: "Font pairings (dev)",
  robots: { index: false, follow: false },
};

/** Development-only gallery of every font pairing a Pro page can use. Returns 404 in production. */
export default function FontsDevPage() {
  if (process.env.NODE_ENV === "production") notFound();
  const pairings = Object.values(FONT_PAIRINGS);
  return (
    <main className="mx-auto max-w-5xl px-4 py-10">
      <h1 className="text-xl font-semibold text-ink">{pairings.length} font pairings</h1>
      <p className="mt-2 text-sm text-mute">Heading font over body font. A generated page uses one pairing.</p>
      <ul className="mt-8 grid gap-4 md:grid-cols-2">
        {pairings.map((f) => (
          <li key={f.id} className="rounded-xl border border-hairline p-5">
            <p className="text-xs text-mute">
              {f.label} <code>({f.id})</code>
            </p>
            <FontPairingShell pairing={f.id}>
              <p className="mt-3 text-3xl font-semibold text-ink" style={{ fontFamily: f.displayVar }}>
                Learn Price Action With Structure
              </p>
              <p className="mt-2 text-sm text-mute" style={{ fontFamily: f.bodyVar }}>
                A free live session with worked examples, written rules and open questions. 0123456789
              </p>
            </FontPairingShell>
          </li>
        ))}
      </ul>
    </main>
  );
}
