import type { Metadata } from "next";
import { DashboardShell } from "@/dashboard/shell";

// Signed-in app. Never indexed (also disallowed in robots.txt via privateRoutes).
export const metadata: Metadata = {
  title: "Dashboard | PostRally",
  robots: { index: false, follow: false },
};

// The session cookie belongs to the API host, so the server can't tell who is signed in: the shell waits
// for the browser to ask, and the pages render after that. Opt out of instant-navigation validation for
// entering /dashboard (navigation between dashboard pages is still checked).
export const instant = false;

export default function Layout({ children }: LayoutProps<"/dashboard">) {
  return (
    <div className="app-theme flex flex-1 flex-col">
      <DashboardShell>{children}</DashboardShell>
    </div>
  );
}
