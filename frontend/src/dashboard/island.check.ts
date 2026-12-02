// Run: npx tsx src/dashboard/island.check.ts
import assert from "node:assert/strict";
import type { CalendarEvent } from "./board";
import { islandState } from "./island";

const now = Date.parse("2026-12-02T10:00:00Z");
const at = (minutes: number) => new Date(now + minutes * 60_000).toISOString();
const ev = (over: Partial<CalendarEvent>): CalendarEvent => ({
  id: crypto.randomUUID(),
  postId: "p1",
  accountName: "acct",
  platform: "x",
  status: "scheduled",
  at: at(60),
  title: null,
  preview: "Launch",
  ...over,
});

assert.deepEqual(islandState([], now), { kind: "idle" });

// Next: earliest future post, all its networks.
const next = islandState([ev({ at: at(120), postId: "p2" }), ev({}), ev({ platform: "linkedin" })], now);
assert.equal(next.kind, "next");
assert.deepEqual(next.kind === "next" && next.networks, ["X", "LinkedIn"]);

// Just posted beats next; older than 10 minutes doesn't count.
assert.equal(islandState([ev({}), ev({ status: "published", at: at(-5) })], now).kind, "posted");
assert.equal(islandState([ev({}), ev({ status: "published", at: at(-30) })], now).kind, "next");

// A failure in the last day beats posted; sending beats everything.
const failed = ev({ status: "failed", at: at(-120), platform: "bluesky" });
assert.equal(islandState([ev({ status: "published", at: at(-5) }), failed], now).kind, "failed");
const sending = islandState([failed, ev({ status: "processing", at: at(-1) }), ev({ status: "pending", at: at(-1) })], now);
assert.deepEqual(sending, { kind: "sending", count: 2, networks: ["X"] });

// A pending job still in the future is upcoming, not sending.
assert.equal(islandState([ev({ status: "pending", at: at(30) })], now).kind, "next");

console.log("island ok");
