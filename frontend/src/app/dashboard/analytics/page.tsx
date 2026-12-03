import type { Metadata } from "next";
import { AnalyticsPage } from "@/dashboard/analytics";

// Renders after the client-side session check in the layout; see app/dashboard/layout.tsx.
export const instant = false;

export const metadata: Metadata = { title: "Analytics | PostRally" };

export default function Page() {
  return <AnalyticsPage />;
}
