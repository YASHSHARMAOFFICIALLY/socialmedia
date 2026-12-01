import type { Metadata } from "next";
import { AccountsPage } from "@/dashboard/accounts";

// Renders after the client-side session check in the layout; see app/dashboard/layout.tsx.
export const instant = false;

export const metadata: Metadata = { title: "Accounts | PostRally" };

export default function Page() {
  return <AccountsPage />;
}
