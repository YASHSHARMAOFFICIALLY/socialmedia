import { useSyncExternalStore } from "react";

// Work that should wait until the page has loaded and the browser is idle: analytics, smooth scroll
// and the animated product demos. Started earlier, they compete with the first paint and make the
// first taps slow (Clarity field data, 2026-11-30: INP 710 ms).
// Safari has no requestIdleCallback; there a short timeout after `load` does the same job.
const IDLE_TIMEOUT_MS = 2000;

let ready = false;
let started = false;
const waiting = new Set<() => void>();

function markReady() {
  ready = true;
  waiting.forEach((run) => run());
  waiting.clear();
}

function whenIdle() {
  if ("requestIdleCallback" in window) {
    window.requestIdleCallback(markReady, { timeout: IDLE_TIMEOUT_MS });
    return;
  }
  setTimeout(markReady, 1);
}

/** Runs `run` once, after the load event and the next idle moment. Browser only. */
export function onAfterLoad(run: () => void) {
  if (ready) {
    run();
    return;
  }
  waiting.add(run);
  if (started) {
    return;
  }
  started = true;
  if (document.readyState === "complete") {
    whenIdle();
    return;
  }
  window.addEventListener("load", whenIdle, { once: true });
}

function subscribe(notify: () => void) {
  onAfterLoad(notify);
  return () => {
    waiting.delete(notify);
  };
}

/** False on the server and until the page has loaded and gone idle; then true. */
export function useAfterLoad() {
  return useSyncExternalStore(
    subscribe,
    () => ready,
    () => false,
  );
}
