"use client";

import { useEffect } from "react";
import { Button } from "@/components/admin/AdminPrimitives";

/** Keeps the portal shell visible and offers a retry instead of a blank "page couldn't load". */
export default function PortalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error("[partner-portal]", error);
  }, [error]);
  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center gap-3 text-center">
      <h2 className="text-lg font-semibold text-ink-black">Something went wrong loading this page</h2>
      <p className="max-w-sm text-sm text-warm-gray">Please try again. If it keeps happening, sign out and back in.</p>
      <Button onClick={() => reset()}>Try again</Button>
    </div>
  );
}
