"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarDays, ChartLine, Check, CreditCard, ChevronsUpDown, PenSquare, Plug, SquareKanban } from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Separator } from "@/components/ui/separator";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useMountEffect } from "@/hooks/use-mount-effect";
import { signOut, useSignedInUser } from "@/lib/session";
import { LogoMark } from "@/landing/sections/site-header";
import { chooseWorkspace, useWorkspaces, type Workspace } from "./workspace";
import { ErrorState, LoadingRows } from "./states";
import { CreateWorkspace } from "./create-workspace";

// Signed-in app frame, after Studio Admin's layout (arhamkhnz/next-shadcn-admin-dashboard, MIT):
// collapsible sidebar with the workspace switcher on top, page header with the sidebar toggle.
// Pages render only once there is a signed-in user and a workspace, so they never handle those cases.

// Only screens that exist are listed (no links to pages that aren't built yet).
const nav = [
  { href: "/dashboard/new", label: "New post", icon: PenSquare },
  { href: "/dashboard", label: "Posts", icon: SquareKanban },
  { href: "/dashboard/calendar", label: "Calendar", icon: CalendarDays },
  { href: "/dashboard/analytics", label: "Analytics", icon: ChartLine },
  { href: "/dashboard/accounts", label: "Accounts", icon: Plug },
  { href: "/dashboard/billing", label: "Plan and billing", icon: CreditCard },
] as const;

export function DashboardShell({ children }: { children: ReactNode }) {
  const user = useSignedInUser();
  if (user === undefined) {
    return <FullPage><LoadingRows label="Checking your session" /></FullPage>;
  }
  if (user === null) {
    return <GoToLogin />;
  }
  return <WithWorkspace userLabel={user.label}>{children}</WithWorkspace>;
}

function FullPage({ children }: { children: ReactNode }) {
  return <main className="mx-auto w-full max-w-md px-4 py-24">{children}</main>;
}

// Signed out: back to login, then straight back here.
function GoToLogin() {
  const pathname = usePathname();
  const href = `/login?next=${encodeURIComponent(pathname)}`;
  useMountEffect(() => {
    window.location.replace(href);
  });
  return (
    <FullPage>
      <p className="text-muted-foreground">
        You&apos;re signed out. <a href={href} className="font-medium text-foreground underline">Log in</a>
      </p>
    </FullPage>
  );
}

function WithWorkspace({ userLabel, children }: { userLabel: string; children: ReactNode }) {
  const { workspaces, current, error, isLoading, mutate } = useWorkspaces();
  if (isLoading) {
    return <FullPage><LoadingRows label="Loading your workspaces" /></FullPage>;
  }
  if (error) {
    return <FullPage><ErrorState what="your workspaces" error={error} retry={() => mutate()} /></FullPage>;
  }
  if (!current) {
    return <FullPage><CreateWorkspace onCreated={() => mutate()} /></FullPage>;
  }
  return (
    <TooltipProvider>
      <SidebarProvider>
        <AppSidebar workspaces={workspaces} current={current} userLabel={userLabel} />
        <SidebarInset className="min-w-0">
          <header className="flex h-12 shrink-0 items-center gap-2 border-b px-4 lg:px-6">
            <SidebarTrigger className="-ml-1" />
            <Separator orientation="vertical" className="mx-1 data-[orientation=vertical]:h-4 data-[orientation=vertical]:self-center" />
            <p className="truncate text-sm text-muted-foreground">{current.name}</p>
          </header>
          {/* key: switching workspace remounts the page, so no state leaks between workspaces. */}
          <div key={current.id} className="flex-1 p-4 lg:p-6">
            {children}
          </div>
        </SidebarInset>
      </SidebarProvider>
    </TooltipProvider>
  );
}

type SidebarProps = { workspaces: Workspace[]; current: Workspace; userLabel: string };

function AppSidebar({ workspaces, current, userLabel }: SidebarProps) {
  const pathname = usePathname();
  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" render={<Link href="/" />} tooltip="PostRally home">
              <LogoMark />
              <span className="font-heading text-xl">PostRally</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <WorkspaceSwitcher workspaces={workspaces} current={current} />
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarMenu>
            {nav.map((item) => (
              <SidebarMenuItem key={item.href}>
                <SidebarMenuButton
                  render={<Link href={item.href} />}
                  isActive={pathname === item.href}
                  tooltip={item.label}
                >
                  <item.icon aria-hidden />
                  <span>{item.label}</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            ))}
          </SidebarMenu>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <p className="truncate px-2 text-sm text-muted-foreground group-data-[collapsible=icon]:hidden">
              {userLabel}
            </p>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <SidebarMenuButton onClick={() => void signOut()} tooltip="Log out">
              <span>Log out</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}

function WorkspaceSwitcher({ workspaces, current }: { workspaces: Workspace[]; current: Workspace }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<SidebarMenuButton className="border" tooltip="Switch workspace" />}>
        <span className="grid size-5 place-items-center rounded bg-foreground text-[11px] font-semibold text-background">
          {current.name.slice(0, 1).toUpperCase()}
        </span>
        <span className="truncate">{current.name}</span>
        <ChevronsUpDown aria-hidden className="ml-auto" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="min-w-56">
        {workspaces.map((w) => (
          <DropdownMenuItem key={w.id} onClick={() => chooseWorkspace(w.id)}>
            <span className="truncate">{w.name}</span>
            {w.id === current.id && <Check aria-label="Current workspace" className="ml-auto" />}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
