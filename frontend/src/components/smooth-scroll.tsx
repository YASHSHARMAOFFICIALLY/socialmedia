"use client";

import dynamic from "next/dynamic";
import { useSyncExternalStore } from "react";
import { useAfterLoad } from "@/lib/after-load";

const reducedMotion = "(prefers-reduced-motion: reduce)";

// Its own chunk, fetched only once it is needed, so Lenis is not part of the first-load JS.
const ReactLenis = dynamic(() => import("lenis/react").then((m) => m.ReactLenis), { ssr: false });

function subscribe(onChange: () => void) {
  const query = window.matchMedia(reducedMotion);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

// Smooth scrolling for the whole page. Turned off when the OS asks for reduced motion.
// Starts after the page has loaded and gone idle, so it never delays the first paint or first taps;
// until then the browser's own scrolling works as usual.
export function SmoothScroll() {
  const reduced = useSyncExternalStore(
    subscribe,
    () => window.matchMedia(reducedMotion).matches,
    () => true,
  );
  const afterLoad = useAfterLoad();
  if (reduced || !afterLoad) return null;
  return <ReactLenis root options={{ anchors: true }} />;
}
