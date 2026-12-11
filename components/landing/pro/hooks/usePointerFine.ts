"use client";

import { useSyncExternalStore } from "react";

const QUERY = "(pointer: fine) and (hover: hover)";

function subscribe(onChange: () => void) {
  const mq = window.matchMedia(QUERY);
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
}

/** True only on desktop/pointer-fine devices with hover capability. False on SSR & touch mobile. */
export function usePointerFine(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(QUERY).matches,
    () => false
  );
}
