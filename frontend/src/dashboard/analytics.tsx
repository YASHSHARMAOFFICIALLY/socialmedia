"use client";

import { BlurFade } from "@/components/ui/blur-fade";
import { useState } from "react";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import MetricCard, { type MetricEvent } from "@/components/kokonutui/metric-card";
import StackedEmptyState from "@/components/kokonutui/stacked-empty-state";
import { NumberTicker } from "@/components/ui/number-ticker";
import { toMetricPoints, type Trend } from "./metric-points";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { BrandGlyph } from "@/landing/components/brand-glyph";
import { useApi } from "./api";
import { useWorkspaces } from "./workspace";
import { platformName } from "./board";
import { EmptyState, ErrorState, LoadingRows } from "./states";

// Last 30 days (the API's default range). Only metrics every network defines the same way are summed;
// each total carries the API's caveat, and the per-network table shows where the numbers come from.

type Total = { key: string; label: string; total: number; caveat: string | null };

type PlatformSummary = {
  platform: string;
  supported: { posts: boolean; accounts: boolean };
  posts: { tracked: number };
  metrics: Record<string, { total: number } | undefined>;
  followers: { latest: number; change: number } | null;
};

type Overview = { range: { from: string; to: string }; platforms: PlatformSummary[]; totals: Total[] };
const DAY_MS = 86_400_000;
const isoDay = (t: number) => new Date(t).toISOString().slice(0, 10);
// 60 days: the chart's 30-day view compares with the 30 days before it.
const trendRange = () => {
  const now = Date.now();
  return new URLSearchParams({ from: isoDay(now - 59 * DAY_MS), to: isoDay(now), grain: "day" }).toString();
};

type TopPost = {
  jobId: string;
  platform: string;
  value: number;
  title: string | null;
  preview: string | null;
  url: string | null;
  publishedAt: string;
};

const TILES = ["followers", "interactions", "likes", "comments"];

const count = new Intl.NumberFormat(undefined);
const compact = new Intl.NumberFormat(undefined, { notation: "compact", maximumFractionDigits: 1 });
const signed = new Intl.NumberFormat(undefined, { signDisplay: "exceptZero" });
const shortDay = new Intl.DateTimeFormat(undefined, { day: "numeric", month: "short", timeZone: "UTC" });

const fmt = (n: number | null | undefined, f = count) => (n == null || !Number.isFinite(n) ? "--" : f.format(n));
const day = (iso: string) => shortDay.format(new Date(`${iso.slice(0, 10)}T00:00:00Z`));

export function AnalyticsPage() {
  const { current } = useWorkspaces();
  const base = current ? `/workspaces/${current.id}/analytics` : null;
  const overview = useApi<Overview>(base && `${base}/overview`);
  const [range] = useState(trendRange);
  const trend = useApi<Trend>(base && `${base}/trends?metric=interactions&${range}`);
  const top = useApi<{ posts: TopPost[] }>(base && `${base}/top-posts?limit=5`);

  const error = overview.error ?? trend.error ?? top.error;
  const retry = () => {
    void overview.mutate();
    void trend.mutate();
    void top.mutate();
  };

  return (
    <div className="max-w-5xl">
      <BlurFade>
        <h1 className="font-heading text-4xl text-foreground">Analytics</h1>
      </BlurFade>
      {overview.data && (
        <p className="mt-1 text-sm text-muted-foreground">
          {day(overview.data.range.from)} to {day(overview.data.range.to)}
        </p>
      )}
      <div className="mt-6">
        {error ? (
          <ErrorState what="your analytics" error={error} retry={retry} />
        ) : !overview.data || !trend.data || !top.data ? (
          <LoadingRows label="Loading your analytics" rows={4} />
        ) : overview.data.platforms.length === 0 ? (
          <StackedEmptyState
            title="No accounts connected yet"
            description="Numbers show up here a day after you connect an account and publish."
            actions={null}
            className="rounded-2xl border border-dashed py-14"
          />
        ) : (
          <Report overview={overview.data} trend={trend.data} top={top.data.posts} />
        )}
      </div>
    </div>
  );
}

function Report({ overview, trend, top }: { overview: Overview; trend: Trend; top: TopPost[] }) {
  const followerChange = overview.platforms.reduce((sum, p) => sum + (p.followers?.change ?? 0), 0);
  const tiles = TILES.map((key) => overview.totals.find((t) => t.key === key)).filter((t) => t !== undefined);

  return (
    <div className="space-y-10">
      {tiles.length === 0 ? (
        <EmptyState title="No numbers yet">Numbers arrive about a day after a post goes out.</EmptyState>
      ) : (
        <KpiStrip tiles={tiles} followerChange={followerChange} />
      )}

      <InteractionsCard trend={trend} top={top} />
      <NetworkTable platforms={overview.platforms} />
      <TopPosts posts={top} />
    </div>
  );
}

// One card split into cells, after Studio Admin's analytics KPI strip.
function KpiStrip({ tiles, followerChange }: { tiles: Total[]; followerChange: number }) {
  return (
    <div className="overflow-hidden rounded-xl bg-card ring-1 ring-foreground/10">
      <div className="grid grid-cols-2 *:data-[slot=card]:rounded-none *:data-[slot=card]:ring-0 lg:grid-cols-4 [&>*:nth-child(n+3)]:border-t lg:[&>*:nth-child(n+3)]:border-t-0 [&>*:nth-child(even)]:border-l lg:[&>*:not(:first-child)]:border-l">
        {tiles.map((t) => (
          <Card key={t.key}>
            <CardHeader>
              <CardTitle className="font-sans text-sm font-normal text-muted-foreground">{t.label}</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              <div className="flex items-center justify-between gap-3">
                <p className="text-2xl leading-none tracking-tight text-foreground tabular-nums">
                  {t.total >= 10_000 ? fmt(t.total, compact) : <NumberTicker value={t.total} className="text-foreground" />}
                </p>
                {t.key === "followers" && followerChange !== 0 && <ChangeBadge value={followerChange} />}
              </div>
              {t.caveat && <p className="text-xs text-muted-foreground">{t.caveat.replace(/`/g, "")}</p>}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

function ChangeBadge({ value }: { value: number }) {
  const up = value > 0;
  const Icon = up ? ArrowUpRight : ArrowDownRight;
  return (
    <Badge className={up ? "bg-[#1d7a45]/10 text-[#1d7a45]" : "bg-destructive/10 text-destructive"}>
      <Icon aria-hidden />
      <span className="tabular-nums">{signed.format(value)}</span>
      <span className="sr-only">{up ? "gained" : "lost"} in 30 days</span>
    </Badge>
  );
}

function InteractionsCard({ trend, top }: { trend: Trend; top: TopPost[] }) {
  const [now] = useState(() => Date.now());
  const { segments, data } = toMetricPoints(trend, now, 60);
  if (segments.length === 0) {
    return null;
  }
  // Pins on the chart: the days your top posts went out.
  const events: MetricEvent[] = top.map((post) => ({
    date: post.publishedAt.slice(0, 10),
    label: post.title?.trim() || post.preview?.trim() || "Post published",
  }));
  return (
    <MetricCard
      label="Interactions gained"
      segments={segments}
      data={data}
      events={events}
      periods={[7, 30]}
      defaultPeriod={30}
      format="number"
      className="max-w-none"
    />
  );
}

function NetworkTable({ platforms }: { platforms: PlatformSummary[] }) {
  return (
    <Card className="gap-2">
      <CardHeader>
        <CardTitle className="font-sans text-base font-semibold">By network</CardTitle>
      </CardHeader>
      <CardContent className="px-0">
        <Table className="[&_td:first-child]:pl-4 [&_td:last-child]:pr-4 [&_th:first-child]:pl-4 [&_th:last-child]:pr-4">
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead>Network</TableHead>
              <TableHead className="text-right">Followers</TableHead>
              <TableHead className="text-right">Change</TableHead>
              <TableHead className="text-right">Interactions</TableHead>
              <TableHead className="text-right">Posts</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {platforms.map((p) => {
              const name = platformName(p.platform);
              const change = p.followers ? signed.format(p.followers.change) : "--";
              return (
                <TableRow key={p.platform} className="hover:bg-transparent">
                  <TableCell className="font-medium">
                    <span className="inline-flex items-center gap-2">
                      <BrandGlyph name={name} className="size-4" />
                      {name}
                    </span>
                  </TableCell>
                  <TableCell className="text-right tabular-nums">{fmt(p.followers?.latest)}</TableCell>
                  <TableCell className="text-right tabular-nums">{change}</TableCell>
                  <TableCell className="text-right tabular-nums">{fmt(p.metrics.interactions?.total)}</TableCell>
                  <TableCell className="text-right tabular-nums">{fmt(p.posts.tracked)}</TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
        <p className="px-4 pt-2 text-xs text-muted-foreground">
          &ldquo;--&rdquo; means the network hasn&apos;t reported that number yet, or doesn&apos;t share it.
        </p>
      </CardContent>
    </Card>
  );
}

function TopPosts({ posts }: { posts: TopPost[] }) {
  return (
    <Card className="gap-2">
      <CardHeader>
        <CardTitle className="font-sans text-base font-semibold">Top posts by interactions</CardTitle>
      </CardHeader>
      <CardContent className="px-0">
        {posts.length === 0 ? (
          <p className="px-4 text-sm text-muted-foreground">No published posts with numbers in these 30 days.</p>
        ) : (
          <Table className="[&_td:first-child]:pl-4 [&_td:last-child]:pr-4 [&_th:first-child]:pl-4 [&_th:last-child]:pr-4">
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead>Post</TableHead>
                <TableHead className="w-28">Published</TableHead>
                <TableHead className="w-28 text-right">Interactions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {posts.map((post) => (
                <TopPostRow key={post.jobId} post={post} />
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}

function TopPostRow({ post }: { post: TopPost }) {
  const name = platformName(post.platform);
  const text = post.title?.trim() || post.preview?.trim() || "Untitled post";
  return (
    <TableRow className="hover:bg-transparent">
      <TableCell className="max-w-0 py-3">
        <span className="flex items-center gap-2">
          <BrandGlyph name={name} className="size-4 shrink-0" />
          <span className="sr-only">{name}:</span>
          {post.url ? (
            <a href={post.url} target="_blank" rel="noreferrer" className="truncate font-medium underline">
              {text}
            </a>
          ) : (
            <span className="truncate font-medium">{text}</span>
          )}
        </span>
      </TableCell>
      <TableCell className="text-muted-foreground tabular-nums">{day(post.publishedAt)}</TableCell>
      <TableCell className="text-right font-medium tabular-nums">{fmt(post.value)}</TableCell>
    </TableRow>
  );
}
