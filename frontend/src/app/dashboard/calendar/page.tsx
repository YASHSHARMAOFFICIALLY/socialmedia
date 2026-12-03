import type { Metadata } from "next";
import { CalendarPage } from "@/dashboard/calendar";

// Renders after the client-side session check in the layout; see app/dashboard/layout.tsx.
export const instant = false;

export const metadata: Metadata = { title: "Calendar | PostRally" };

export default function Page() {
  return <CalendarPage />;
}
