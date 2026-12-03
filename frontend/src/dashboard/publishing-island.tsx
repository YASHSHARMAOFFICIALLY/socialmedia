"use client";

import { useState } from "react";
import Link from "next/link";
import { CircleAlert, CircleCheck, LoaderCircle, Send } from "lucide-react";
import {
  DynamicContainer,
  DynamicIsland,
  DynamicIslandProvider,
  useDynamicIslandSize,
  type SizePresets,
} from "@/components/ui/dynamic-island";
import { BrandGlyph } from "@/landing/components/brand-glyph";
import { useApi } from "./api";
import type { CalendarData } from "./board";
import { islandState, type IslandState } from "./island";

// Live publishing status in the app header (Cult UI dynamic-island): grows while posts are going out or
// when one failed, then settles back to what's next. Polls the calendar for the last day and next week.

const REFRESH_MS = 15_000;
const DAY_MS = 86_400_000;

const size: Record<IslandState["kind"], SizePresets> = {
  idle: "compact",
  next: "compactLong",
  posted: "compactLong",
  sending: "compactLong",
  failed: "long",
};

const whenFormat = new Intl.DateTimeFormat(undefined, {
  weekday: "short",
  hour: "2-digit",
  minute: "2-digit",
});

function windowQuery() {
  const now = Date.now();
  const from = new Date(now - DAY_MS).toISOString();
  const to = new Date(now + 7 * DAY_MS).toISOString();
  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  return new URLSearchParams({ from, to, timezone }).toString();
}

export function PublishingIsland({ base }: { base: string }) {
  return (
    <DynamicIslandProvider initialSize="compact">
      <IslandBody base={base} />
    </DynamicIslandProvider>
  );
}

function IslandBody({ base }: { base: string }) {
  const { setSize } = useDynamicIslandSize();
  const [query] = useState(windowQuery);
  const [state, setState] = useState<IslandState | null>(null);
  // Resize when new data lands (an SWR callback, not an effect); the island's spring does the rest.
  useApi<CalendarData>(`${base}/calendar?${query}`, {
    refreshInterval: REFRESH_MS,
    onSuccess: (data) => {
      const next = islandState(data.events, Date.now());
      setState(next);
      setSize(size[next.kind]);
    },
  });

  if (!state) {
    return null;
  }
  return (
    <Link href="/dashboard" aria-label="Publishing status. Open the posts board." className="block rounded-full">
      <DynamicIsland id="publishing-island">
        <DynamicContainer key={state.kind} className="flex h-full w-full items-center gap-2.5 px-4 text-white">
          <IslandContent state={state} />
        </DynamicContainer>
      </DynamicIsland>
    </Link>
  );
}

function Glyphs({ networks }: { networks: string[] }) {
  return (
    <span className="flex shrink-0 -space-x-1">
      {networks.slice(0, 3).map((name) => (
        <span key={name} className="grid size-5 place-items-center rounded-full bg-white ring-2 ring-black">
          <BrandGlyph name={name} className="size-3" />
        </span>
      ))}
    </span>
  );
}

function Line({ title, detail }: { title: string; detail?: string }) {
  return (
    <span role="status" className="min-w-0 flex-1 text-left leading-tight">
      <span className="block truncate text-[13px] font-medium">{title}</span>
      {detail && <span className="block truncate text-xs text-white/60">{detail}</span>}
    </span>
  );
}

function IslandContent({ state }: { state: IslandState }) {
  switch (state.kind) {
    case "idle":
      return (
        <>
          <Send aria-hidden className="size-4 shrink-0 text-white/60" />
          <Line title="Nothing scheduled" />
        </>
      );
    case "next":
      return (
        <>
          <Glyphs networks={state.networks} />
          <Line title={`Next · ${whenFormat.format(new Date(state.at))}`} detail={state.text} />
        </>
      );
    case "sending":
      return (
        <>
          <LoaderCircle aria-hidden className="size-4 shrink-0 animate-spin text-(--brand) motion-reduce:animate-none" />
          <Line
            title={`Publishing to ${state.count} ${state.count === 1 ? "network" : "networks"}`}
            detail={state.networks.join(", ")}
          />
        </>
      );
    case "posted":
      return (
        <>
          <CircleCheck aria-hidden className="size-4 shrink-0 text-emerald-400" />
          <Line title={`Posted to ${state.networks.join(", ")}`} detail={state.text} />
        </>
      );
    case "failed":
      return (
        <>
          <CircleAlert aria-hidden className="size-5 shrink-0 text-red-400" />
          <Line
            title={`Failed on ${state.networks.join(", ")}`}
            detail={`${state.text} · Open the board to retry`}
          />
        </>
      );
  }
}
