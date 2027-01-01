"use client";

import { useEffect, useState } from "react";

/** A typed value, once typing pauses. Emptying the field counts at once. */
export function useDebounced(value: string, ms = 300): string {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setSettled(value), value ? ms : 0);
    return () => clearTimeout(t);
  }, [value, ms]);
  return value ? settled : "";
}
