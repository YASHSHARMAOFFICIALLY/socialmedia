import type { Metadata } from "next";
import { ComposerPage } from "@/dashboard/composer";

// Renders after the client-side session check in the layout; see app/dashboard/layout.tsx.
export const instant = false;

export const metadata: Metadata = { title: "New post | PostRally" };

export default function Page() {
  return <ComposerPage />;
}
