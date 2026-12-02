import { platformName, type CalendarEvent } from "./board";

// What the publishing island in the app header says, from calendar events (one per destination).
// Most urgent first: sending now, then a recent failure, then just posted, then what's next.
// Pure, so island.check.ts can test it.

export type IslandState =
  | { kind: "sending"; count: number; networks: string[] }
  | { kind: "failed"; count: number; text: string; networks: string[] }
  | { kind: "posted"; text: string; networks: string[] }
  | { kind: "next"; at: string; text: string; networks: string[] }
  | { kind: "idle" };

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;
/** A post counts as "just posted" for this long, then the island moves on to what's next. */
export const POSTED_FOR_MS = 10 * MINUTE;

const textOf = (e: CalendarEvent) => e.title?.trim() || e.preview?.trim() || "Untitled post";
const networksOf = (events: CalendarEvent[]) => [...new Set(events.map((e) => platformName(e.platform)))];
const time = (e: CalendarEvent) => Date.parse(e.at);

export function islandState(events: CalendarEvent[], now: number): IslandState {
  const sending = events.filter((e) => e.status === "processing" || (e.status === "pending" && time(e) <= now));
  if (sending.length > 0) {
    return { kind: "sending", count: sending.length, networks: networksOf(sending) };
  }

  const failed = events.filter((e) => e.status === "failed" && now - time(e) <= DAY);
  if (failed.length > 0) {
    const latest = failed.reduce((a, b) => (time(b) > time(a) ? b : a));
    return { kind: "failed", count: failed.length, text: textOf(latest), networks: networksOf(failed) };
  }

  const posted = events.filter((e) => e.status === "published" && now - time(e) <= POSTED_FOR_MS);
  if (posted.length > 0) {
    const latest = posted.reduce((a, b) => (time(b) > time(a) ? b : a));
    const same = posted.filter((e) => e.postId === latest.postId);
    return { kind: "posted", text: textOf(latest), networks: networksOf(same) };
  }

  const upcoming = events.filter((e) => (e.status === "scheduled" || e.status === "pending") && time(e) > now);
  if (upcoming.length > 0) {
    const first = upcoming.reduce((a, b) => (time(b) < time(a) ? b : a));
    const same = upcoming.filter((e) => e.postId === first.postId);
    return { kind: "next", at: first.at, text: textOf(first), networks: networksOf(same) };
  }

  return { kind: "idle" };
}
