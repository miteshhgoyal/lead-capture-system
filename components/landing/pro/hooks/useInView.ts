"use client";

import { useEffect, useState, type RefObject } from "react";

export interface UseInViewOptions {
  once?: boolean;
  threshold?: number;
  rootMargin?: string;
  initial?: boolean;
}

/** IntersectionObserver visibility hook so animations and rAF loops park off-screen. */
export function useInView(
  ref: RefObject<Element | null>,
  { once = false, threshold = 0.05, rootMargin = "0px", initial = false }: UseInViewOptions = {}
): boolean {
  const [inView, setInView] = useState(initial);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setInView(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        const hit = entries.some((e) => e.isIntersecting);
        if (hit) {
          setInView(true);
          if (once) io.disconnect();
        } else if (!once) {
          setInView(false);
        }
      },
      { threshold, rootMargin }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [ref, once, threshold, rootMargin]);

  return inView;
}
