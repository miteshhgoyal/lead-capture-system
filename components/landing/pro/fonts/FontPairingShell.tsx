import type { ReactNode } from "react";
import { fontHrefs, isRuntimePairing } from "@/lib/page-builder/fonts";
import type { FontPairingId } from "@/lib/page-builder/types";

/**
 * Server-only wrapper that loads ONLY the active font pairing's next/font module.
 * Legacy pages and `inter-tight` load zero additional fonts.
 */
export async function FontPairingShell({
  pairing,
  children,
}: {
  pairing?: FontPairingId;
  children: ReactNode;
}) {
  if (isRuntimePairing(pairing)) {
    return (
      <div className="pro-font-active">
        {fontHrefs(pairing).map((href) => (
          <link key={href} rel="stylesheet" href={href} precedence="default" />
        ))}
        {children}
      </div>
    );
  }

  switch (pairing) {
    case "fraunces-jakarta": {
      const { FrauncesJakartaFont } = await import("./pairings/FrauncesJakarta");
      return <FrauncesJakartaFont>{children}</FrauncesJakartaFont>;
    }
    case "space-mono": {
      const { SpaceMonoFont } = await import("./pairings/SpaceMono");
      return <SpaceMonoFont>{children}</SpaceMonoFont>;
    }
    case "syne-inter": {
      const { SyneInterFont } = await import("./pairings/SyneInter");
      return <SyneInterFont>{children}</SyneInterFont>;
    }
    case "serif-dm": {
      const { SerifDmFont } = await import("./pairings/SerifDm");
      return <SerifDmFont>{children}</SerifDmFont>;
    }
    case "bricolage-inter": {
      const { BricolageInterFont } = await import("./pairings/BricolageInter");
      return <BricolageInterFont>{children}</BricolageInterFont>;
    }
    case "jakarta-jetbrains": {
      const { JakartaJetbrainsFont } = await import("./pairings/JakartaJetbrains");
      return <JakartaJetbrainsFont>{children}</JakartaJetbrainsFont>;
    }
    default:
      return <>{children}</>;
  }
}
