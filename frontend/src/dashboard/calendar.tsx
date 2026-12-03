"use client";

import { BlurFade } from "@/components/ui/blur-fade";
import { useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ButtonGroup } from "@/components/ui/button-group";
import { BrandGlyph } from "@/landing/components/brand-glyph";
import { cn } from "@/lib/utils";
import { useApi } from "./api";
import { useWorkspaces } from "./workspace";
import { platformName, type CalendarEvent } from "./board";
import { localToday, monthCells, shiftMonth } from "./month";
import { ErrorState, LoadingRows } from "./states";

// Month calendar of every destination (one chip per network), in the viewer's time zone.
// Read-only: posts are written in the composer or from Claude, ChatGPT, Cursor and the CLI.

type MonthData = { events: CalendarEvent[]; days: Record<string, CalendarEvent[]>; truncated: boolean };

const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
const weekdays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const MAX_CHIPS = 3;

const monthTitle = new Intl.DateTimeFormat(undefined, { month: "long", year: "numeric", timeZone: "UTC" });
const dayTitle = new Intl.DateTimeFormat(undefined, { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });

const asUtcDate = (isoDay: string) => new Date(`${isoDay}T00:00:00Z`);
const timeOf = (event: CalendarEvent) => (event.localAt ?? "").slice(11, 16);
const textOf = (event: CalendarEvent) => event.title?.trim() || event.preview?.trim() || "Untitled post";

export function CalendarPage() {
  const { current } = useWorkspaces();
  const today = localToday();
  const [month, setMonth] = useState(() => today.slice(0, 7));
  const query = new URLSearchParams({ month, timezone }).toString();
  const base = current ? `/workspaces/${current.id}` : null;
  const data = useApi<MonthData>(base && `${base}/calendar?${query}`);

  const monthName = monthTitle.format(asUtcDate(`${month}-01`));
  // Posts, not destinations: one post to X and LinkedIn counts once.
  const eventCount = data.data && new Set(data.data.events.map((e) => e.postId)).size;

  return (
    <div>
      <BlurFade>
        <h1 className="font-heading text-4xl text-foreground">Calendar</h1>
      </BlurFade>
      {/* Toolbar after Studio Admin's calendar header: title and counts left, navigation right. */}
      <div className="mt-6 overflow-hidden rounded-md border">
        <div className="flex flex-col gap-3 border-b bg-sidebar p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <p className="text-lg leading-none font-medium text-foreground" aria-live="polite">{monthName}</p>
            <p className="mt-1 text-sm text-muted-foreground">
              {eventCount === undefined ? "Loading" : `${eventCount} ${eventCount === 1 ? "post" : "posts"}`}
              {" · times in "}
              {timezone.replace(/_/g, " ")}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <ButtonGroup>
              <Button variant="outline" size="icon-lg" aria-label="Previous month" onClick={() => setMonth(shiftMonth(month, -1))}>
                <ChevronLeft aria-hidden />
              </Button>
              <Button variant="outline" size="lg" onClick={() => setMonth(today.slice(0, 7))}>
                Today
              </Button>
              <Button variant="outline" size="icon-lg" aria-label="Next month" onClick={() => setMonth(shiftMonth(month, 1))}>
                <ChevronRight aria-hidden />
              </Button>
            </ButtonGroup>
            <Button size="lg" nativeButton={false} render={<Link href="/dashboard/new" />}>
              <Plus aria-hidden />
              New post
            </Button>
          </div>
        </div>
        <div className="p-2 md:p-0">
        {data.error ? (
          <ErrorState what="the calendar" error={data.error} retry={() => void data.mutate()} />
        ) : !data.data ? (
          <LoadingRows label="Loading the calendar" rows={5} />
        ) : (
          <>
            <MonthGrid month={month} today={today} days={data.data.days} />
            <Agenda days={data.data.days} />
            {data.data.events.length === 0 && (
              <p className="border-t p-4 text-sm text-muted-foreground">
                Nothing scheduled this month.{" "}
                <Link href="/dashboard/new" className="font-medium text-foreground underline">
                  Write a post
                </Link>
              </p>
            )}
            {data.data.truncated && (
              <p className="border-t p-4 text-sm text-muted-foreground">Showing the first 1,000 destinations this month.</p>
            )}
          </>
        )}
        </div>
      </div>
    </div>
  );
}

type DaysProps = { days: Record<string, CalendarEvent[]> };

// Seven-column grid from md up; phones get the agenda list instead.
function MonthGrid({ month, today, days }: DaysProps & { month: string; today: string }) {
  return (
    <table className="hidden w-full table-fixed border-collapse md:table [&_td]:border-t [&_td:not(:last-child)]:border-r">
      <thead>
        <tr>
          {weekdays.map((d) => (
            <th key={d} scope="col" className="px-2 py-2 text-left text-xs font-medium text-muted-foreground">
              {d}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {monthCells(month).map((week) => (
          <tr key={week[0].date}>
            {week.map((cell) => (
              <td
                key={cell.date}
                className={cn("h-28 p-1.5 align-top", !cell.inMonth && "bg-muted/60")}
              >
                <DayCell date={cell.date} isToday={cell.date === today} inMonth={cell.inMonth} events={days[cell.date] ?? []} />
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

type DayCellProps = { date: string; isToday: boolean; inMonth: boolean; events: CalendarEvent[] };

function DayCell({ date, isToday, inMonth, events }: DayCellProps) {
  const shown = events.slice(0, MAX_CHIPS);
  const hidden = events.length - shown.length;
  return (
    <div>
      <p
        className={cn(
          "grid size-6 place-items-center rounded-full text-xs tabular-nums",
          inMonth ? "text-foreground" : "text-muted-foreground",
          isToday && "bg-foreground font-semibold text-background",
        )}
        aria-label={dayTitle.format(asUtcDate(date)) + (isToday ? " (today)" : "")}
      >
        {Number(date.slice(8))}
      </p>
      <ul className="mt-1 space-y-1">
        {shown.map((event) => (
          <li key={event.id}>
            <EventChip event={event} />
          </li>
        ))}
      </ul>
      {hidden > 0 && <p className="mt-1 px-1 text-xs text-muted-foreground">+{hidden} more</p>}
    </div>
  );
}

function EventChip({ event }: { event: CalendarEvent }) {
  const name = platformName(event.platform);
  const failed = event.status === "failed";
  const done = event.status === "published";
  return (
    <p
      title={`${name}: ${textOf(event)}`}
      className={cn(
        "flex items-center gap-1 rounded px-1 py-0.5 text-xs",
        failed ? "bg-destructive/10 text-destructive" : "bg-muted text-foreground",
      )}
    >
      <BrandGlyph name={name} className="size-3 shrink-0" />
      <span className="shrink-0 text-muted-foreground tabular-nums">{timeOf(event)}</span>
      <span className={cn("truncate", done && "text-muted-foreground")}>{textOf(event)}</span>
      {failed && <span className="sr-only">(failed)</span>}
    </p>
  );
}

// Phones: only days that have something, as a list.
function Agenda({ days }: DaysProps) {
  const dates = Object.keys(days).sort();
  if (dates.length === 0) {
    return null;
  }
  return (
    <ol className="space-y-4 md:hidden">
      {dates.map((date) => (
        <li key={date}>
          <h2 className="text-sm font-semibold text-foreground">{dayTitle.format(asUtcDate(date))}</h2>
          <ul className="mt-2 divide-y rounded-lg border">
            {days[date].map((event) => (
              <li key={event.id} className="flex items-center gap-3 p-3 text-sm">
                <BrandGlyph name={platformName(event.platform)} className="size-4 shrink-0" />
                <span className="text-muted-foreground tabular-nums">{timeOf(event)}</span>
                <span className="min-w-0 flex-1 truncate text-foreground">{textOf(event)}</span>
                {event.status === "failed" && <span className="text-xs font-medium text-destructive">Failed</span>}
              </li>
            ))}
          </ul>
        </li>
      ))}
    </ol>
  );
}
