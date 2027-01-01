"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";

const LightPillar = dynamic(() => import("@/components/ui/reactbits/LightPillar"), { ssr: false });
const WebThreads = dynamic(() => import("@/components/ui/reactbits/WebThreads"), { ssr: false });
const THREADS = ["#1d5fe0", "#6ea8ff", "#4be3b6"];

/** Starts a moving background once the page is idle and the section is near. Never for reduced motion or data saving: the CSS behind it is complete. */
function useLit() {
  const ref = useRef<HTMLDivElement>(null);
  const [lit, setLit] = useState<"" | "small" | "large">("");
  useEffect(() => {
    const saver = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    if (saver || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let timer = 0;
    const io = new IntersectionObserver((es) => {
      if (!es.some((e) => e.isIntersecting)) return;
      io.disconnect();
      timer = window.setTimeout(() => setLit(matchMedia("(min-width: 1024px)").matches ? "large" : "small"), 350);
    }, { rootMargin: "400px" });
    io.observe(ref.current!);
    return () => { io.disconnect(); clearTimeout(timer); };
  }, []);
  return [ref, lit] as const;
}

/** Hero: a beam of light that stands behind the phone (React Bits "LightPillar"). */
export function HeroBackground() {
  const [ref, lit] = useLit();
  return (
    <div ref={ref} aria-hidden="true" className="hero-bg absolute inset-0 overflow-hidden">
      <div className="grid-floor absolute inset-0" />
      <div className="beam-edge absolute bottom-0 max-lg:inset-x-[-20%] max-lg:h-[62%] lg:inset-y-0 lg:-right-[6%] lg:w-[64%]">
        {lit && <LightPillar topColor="#2f74ff" bottomColor="#4be3b6" intensity={1.05} bloom={0.7} glowAmount={0.0022} pillarWidth={3.4} pillarRotation={22} rotationSpeed={0.22} noiseIntensity={0.25} clickPulse={false} quality={lit === "large" ? "medium" : "low"} resolution={lit === "large" ? 0.75 : 0.5} className="hero-beam !absolute inset-0 size-full" />}
      </div>
      <div className="hero-veil absolute inset-0" />
    </div>
  );
}

/** Sign-up: many threads meeting at one point, like followers at one link (React Bits "WebThreads"). */
export function JoinBackground() {
  const [ref, lit] = useLit();
  return (
    <div ref={ref} aria-hidden="true" className="absolute inset-0 overflow-hidden">
      <div className="grid-floor absolute inset-0" />
      {/* Plain blending and a capped layer: whatever it draws, the page behind stays dark and the text readable. */}
      {lit && <div className="join-threads absolute inset-0 opacity-45"><WebThreads colors={THREADS} threadCount={lit === "large" ? 8 : 5} speed={0.5} dpr={1} pulseOnClick={false} className="!absolute inset-0 size-full" /></div>}
    </div>
  );
}
