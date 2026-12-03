import type { MetricPoint } from "@/components/kokonutui/metric-card";
import { platformName } from "./board";

// trends?metric=interactions (gained per day, per network) -> Kokonut metric-card points: one point per day,
// one part per network. Pure, so metric-points.check.ts can test it.

export type Point = { bucket: string; value: number | null };

export type Trend = { byPlatform: Record<string, Point[]> };

const DAY_MS = 86_400_000;
const isoDay = (t: number) => new Date(t).toISOString().slice(0, 10);

/** The last `days` days up to `endMs`, oldest first. Days a network didn't report count as 0. */
export function toMetricPoints(trend: Trend, endMs: number, days: number): { segments: string[]; data: MetricPoint[] } {
  const networks = Object.keys(trend.byPlatform).sort();
  const byDay = networks.map((n) => {
    const entries = trend.byPlatform[n].map((p): [string, number] => [p.bucket.slice(0, 10), p.value ?? 0]);
    return new Map(entries);
  });
  const data: MetricPoint[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const date = isoDay(endMs - i * DAY_MS);
    data.push({ date, parts: byDay.map((m) => m.get(date) ?? 0) });
  }
  return { segments: networks.map(platformName), data };
}
