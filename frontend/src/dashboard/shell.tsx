"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarDays, ChartLine, Check, CreditCard, ChevronsUpDown, PenSquare, Plug, SquareKanban } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AnimateIcon } from "@/components/animate-ui/icons/icon";
import { SendIcon } from "@/components/animate-ui/icons/send";
import { SquareKanbanIcon } from "@/components/animate-ui/icons/square-kanban";
import { AlarmClockIcon } from "@/components/animate-ui/icons/alarm-clock";
import { ChartLineIcon } from "@/components/animate-ui/icons/chart-line";
import { PlugZapIcon } from "@/components/animate-ui/icons/plug-zap";
import { BadgeCheckIcon } from "@/components/animate-ui/icons/badge-check";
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
import { signOut, useSignedInUser } from "@/lib/session";
import { LogoMark } from "@/landing/sections/site-header";
import { chooseWorkspace, useWorkspaces, type Workspace } from "./workspace";
import { ErrorState, LoadingRows } from "./states";
import StackedEmptyState from "@/components/kokonutui/stacked-empty-state";
import { BlurFade } from "@/components/ui/blur-fade";
import { CreateWorkspace } from "./create-workspace";
import { ToastProvider } from "./toast";
import { PublishingIsland } from "./publishing-island";

// App frame, after Studio Admin's layout (arhamkhnz/next-shadcn-admin-dashboard, MIT): collapsible sidebar,
// page header with the sidebar toggle. Signed out, the same frame shows every section with Log in / Sign up
// on the right of the header and a short "what's here" per page, so a direct visit never bounces away.
// Pages render only once there is a signed-in user and a workspace, so they never handle those cases.

// Only screens that exist are listed (no links to pages that aren't built yet).
// `icon` (lucide) draws the signed-out card; `Animated` (Animate UI) is the sidebar icon, played on row hover.
const nav = [
  {
    href: "/dashboard/new",
    label: "New post",
    icon: PenSquare,
    Animated: SendIcon,
    about: "Write once, pick your accounts, then save a draft, schedule it or publish now.",
  },
  {
    href: "/dashboard",
    label: "Posts",
    icon: SquareKanban,
    Animated: SquareKanbanIcon,
    about: "Every post on one board: drafts, waiting for approval, scheduled and published.",
  },
  {
    href: "/dashboard/calendar",
    label: "Calendar",
    icon: CalendarDays,
    Animated: AlarmClockIcon,
    about: "Your month at a glance, every network in your own time zone.",
  },
  {
    href: "/dashboard/analytics",
    label: "Analytics",
    icon: ChartLine,
    Animated: ChartLineIcon,
    about: "Followers, interactions and your top posts across every network.",
  },
  {
    href: "/dashboard/accounts",
    label: "Accounts",
    icon: Plug,
    Animated: PlugZapIcon,
    about: "Connect X, LinkedIn, Instagram, Threads, Bluesky and more.",
  },
  {
    href: "/dashboard/billing",
    label: "Plan and billing",
    icon: CreditCard,
    Animated: BadgeCheckIcon,
    about: "Your plan, usage and invoices. Paid plans start with a free trial.",
  },
] as const;

export function DashboardShell({ children }: { children: ReactNode }) {
  const user = useSignedInUser();
  if (user === undefined) {
    return <FullPage><LoadingRows label="Checking your session" /></FullPage>;
  }
  if (user === null) {
    return <GuestApp />;
  }
  return <WithWorkspace userLabel={user.label}>{children}</WithWorkspace>;
}

function FullPage({ children }: { children: ReactNode }) {
  return <main className="mx-auto w-full max-w-md px-4 py-24">{children}</main>;
}

type FrameProps = {
  sidebarTop?: ReactNode;
  sidebarFooter: ReactNode;
  title: string;
  headerRight?: ReactNode;
  /** Centred in the header, floating over the page edge when it grows (the publishing island). */
  headerCenter?: ReactNode;
  children: ReactNode;
};

// The one frame both signed-in and signed-out visitors see.
function Frame({ sidebarTop, sidebarFooter, title, headerRight, headerCenter, children }: FrameProps) {
  return (
    <TooltipProvider>
      <SidebarProvider>
        <AppSidebar top={sidebarTop} footer={sidebarFooter} />
        <SidebarInset className="min-w-0">
          <header className="relative flex h-12 shrink-0 items-center gap-2 border-b px-4 lg:px-6">
            <SidebarTrigger className="-ml-1" />
            <Separator orientation="vertical" className="mx-1 data-[orientation=vertical]:h-4 data-[orientation=vertical]:self-center" />
            <p className="truncate text-sm text-muted-foreground">{title}</p>
            {headerRight && <div className="ml-auto flex items-center gap-2">{headerRight}</div>}
            {headerCenter && <div className="absolute top-1 left-1/2 z-30 -translate-x-1/2">{headerCenter}</div>}
          </header>
          {children}
        </SidebarInset>
      </SidebarProvider>
    </TooltipProvider>
  );
}

// Signed out (or the session expired): show the app, ask to log in to continue. Login comes back here.
function GuestApp() {
  const pathname = usePathname();
  const next = encodeURIComponent(pathname);
  const page = nav.find((item) => item.href === pathname) ?? nav[1];
  const loginButtons = (
    <>
      <Button variant="ghost" size="lg" nativeButton={false} render={<a href={`/signup?next=${next}`} />}>
        Sign up
      </Button>
      <Button size="lg" nativeButton={false} render={<a href={`/login?next=${next}`} />}>
        Log in
      </Button>
    </>
  );
  const footer = (
    <SidebarMenuItem>
      <p className="px-2 text-sm text-muted-foreground group-data-[collapsible=icon]:hidden">Not signed in</p>
    </SidebarMenuItem>
  );
  return (
    <Frame title="PostRally" headerRight={loginButtons} sidebarFooter={footer}>
      <div className="flex-1 p-4 lg:p-6">
        <BlurFade>
          <h1 className="font-heading text-4xl text-foreground">{page.label}</h1>
        </BlurFade>
        <BlurFade delay={0.05}>
          <StackedEmptyState
            icon={page.icon}
            title={page.about}
            description="Log in to continue, or create a free account. Paid plans start with a 7-day trial."
            className="mt-8 max-w-2xl rounded-2xl border border-dashed py-14"
            actions={
              <>
                <Button size="lg" nativeButton={false} render={<a href={`/login?next=${next}`} />}>
                  Log in
                </Button>
                <Button variant="outline" size="lg" nativeButton={false} render={<a href={`/signup?next=${next}`} />}>
                  Create a free account
                </Button>
              </>
            }
          />
        </BlurFade>
      </div>
    </Frame>
  );
}

function WithWorkspace({ userLabel, children }: { userLabel: string; children: ReactNode }) {
  const { workspaces, current, error, isLoading, mutate } = useWorkspaces();
  if (isLoading) {
    return <FullPage><LoadingRows label="Loading your workspaces" /></FullPage>;
  }
  // The sign-in hint cookie can outlive the real session: treat "not signed in" as signed out.
  if (error?.status === 401) {
    return <GuestApp />;
  }
  if (error) {
    return <FullPage><ErrorState what="your workspaces" error={error} retry={() => mutate()} /></FullPage>;
  }
  if (!current) {
    return <FullPage><CreateWorkspace onCreated={() => mutate()} /></FullPage>;
  }
  const footer = (
    <>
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
    </>
  );
  return (
    <Frame
      title={current.name}
      headerCenter={<PublishingIsland key={current.id} base={`/workspaces/${current.id}`} />}
      sidebarTop={<WorkspaceSwitcher workspaces={workspaces} current={current} />}
      sidebarFooter={footer}
    >
      <ToastProvider>
        {/* key: switching workspace remounts the page, so no state leaks between workspaces. */}
        <div key={current.id} className="flex-1 p-4 lg:p-6">
          {children}
        </div>
      </ToastProvider>
    </Frame>
  );
}

type SidebarProps = { top?: ReactNode; footer: ReactNode };

function AppSidebar({ top, footer }: SidebarProps) {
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
          {top && <SidebarMenuItem>{top}</SidebarMenuItem>}
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarMenu>
            {nav.map((item) => (
              <SidebarMenuItem key={item.href}>
                <AnimateIcon animateOnHover asChild>
                  <SidebarMenuButton
                    render={<Link href={item.href} />}
                    isActive={pathname === item.href}
                    tooltip={item.label}
                  >
                    <item.Animated aria-hidden />
                    <span>{item.label}</span>
                  </SidebarMenuButton>
                </AnimateIcon>
              </SidebarMenuItem>
            ))}
          </SidebarMenu>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter>
        <SidebarMenu>{footer}</SidebarMenu>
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
