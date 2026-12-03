"use client";

import dynamic from "next/dynamic";
import { useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { useAfterLoad } from "@/lib/after-load";

// Off for reduced motion, and on touch screens: Lenis leaves finger scrolling native by default
// (syncTouch off), so there it only cost main-thread time after load (~200 ms on a 4x-throttled phone,
// docs/perf-audit-2026-11-30.md).
const noSmoothScroll = "(prefers-reduced-motion: reduce), (pointer: coarse)";

// Its own chunk, fetched only once it is needed, so Lenis is not part of the first-load JS.
const ReactLenis = dynamic(() => import("lenis/react").then((m) => m.ReactLenis), { ssr: false });

function subscribe(onChange: () => void) {
  const query = window.matchMedia(noSmoothScroll);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

// Smooth scrolling for the whole page (mouse wheel and trackpad).
// Starts after the page has loaded and gone idle, so it never delays the first paint or first taps;
// until then the browser's own scrolling works as usual.
export function SmoothScroll() {
  const off = useSyncExternalStore(
    subscribe,
    () => window.matchMedia(noSmoothScroll).matches,
    () => true,
  );
  const afterLoad = useAfterLoad();
  // The dashboard scrolls inside its own panels (sidebar, columns); Lenis on the root would fight them.
  const inApp = usePathname().startsWith("/dashboard");
  if (off || !afterLoad || inApp) return null;
  return <ReactLenis root options={{ anchors: true }} />;
}
