"use client";

import { onAfterLoad } from "@/lib/after-load";

const projectId = "zf6jqmmwh2";

// Microsoft Clarity session analytics. Starts once, in the browser, after the page has loaded and
// gone idle; the library is its own chunk, so it is not in the first-load JS either.
// Module scope runs once per page load, so StrictMode's double mount can't start it twice.
if (typeof window !== "undefined") {
  onAfterLoad(() => {
    void import("@microsoft/clarity").then((m) => m.default.init(projectId));
  });
}

export function ClarityAnalytics() {
  return null;
}
