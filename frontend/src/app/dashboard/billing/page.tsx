import { Suspense } from "react";
import type { Metadata } from "next";
import { BillingPage } from "@/dashboard/billing";

// Renders after the client-side session check in the layout; see app/dashboard/layout.tsx.
export const instant = false;

export const metadata: Metadata = { title: "Plan and billing | PostRally" };

// Suspense: the page reads ?plan= (useSearchParams), which has no value at build time.
export default function Page() {
  return (
    <Suspense>
      <BillingPage />
    </Suspense>
  );
}
