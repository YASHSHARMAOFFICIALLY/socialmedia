"use client";

import { useState, type ReactNode } from "react";
import { useAfterLoad } from "@/lib/after-load";

// Mounts `children` (an animated demo) only after the page has loaded and the slot is within
// 600px of the viewport. Until then `fallback` holds the space, so nothing shifts when it appears.
// next/dynamic only fetches a chunk when its component renders, so the demo's JS waits too.
const NEAR_VIEWPORT = "600px 0px";

export function LoadWhenVisible({ children, fallback = null }: { children: ReactNode; fallback?: ReactNode }) {
  const afterLoad = useAfterLoad();
  const [near, setNear] = useState(false);

  function watch(slot: HTMLDivElement | null) {
    if (!slot || near) {
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) {
          return;
        }
        setNear(true);
        observer.disconnect();
      },
      { rootMargin: NEAR_VIEWPORT },
    );
    observer.observe(slot);
    return () => observer.disconnect();
  }

  const show = afterLoad && near;
  return (
    // A real box (not display: contents), or IntersectionObserver has nothing to watch.
    <div ref={watch} className="h-full w-full">
      {show ? children : fallback}
    </div>
  );
}
