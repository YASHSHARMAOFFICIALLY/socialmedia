"use client";

import { startTransition, useState, type ReactNode } from "react";
import { onAfterLoad } from "@/lib/after-load";

// Mounts `children` (an animated demo) only after the page has loaded and the slot is within
// 600px of the viewport. Until then `fallback` holds the space, so nothing shifts when it appears.
// next/dynamic only fetches a chunk when its component renders, so the demo's JS waits too.
// The mount is a transition: React renders the demo in slices and yields between them, so mounting
// the demos no longer blocks the main thread in one long task (docs/perf-audit-2026-11-30.md).
const NEAR_VIEWPORT = "600px 0px";

export function LoadWhenVisible({ children, fallback = null }: { children: ReactNode; fallback?: ReactNode }) {
  const [show, setShow] = useState(false);

  function watch(slot: HTMLDivElement | null) {
    if (!slot || show) {
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) {
          return;
        }
        observer.disconnect();
        onAfterLoad(() => {
          startTransition(() => setShow(true));
        });
      },
      { rootMargin: NEAR_VIEWPORT },
    );
    observer.observe(slot);
    return () => observer.disconnect();
  }

  return (
    // A real box (not display: contents), or IntersectionObserver has nothing to watch.
    <div ref={watch} className="h-full w-full">
      {show ? children : fallback}
    </div>
  );
}
