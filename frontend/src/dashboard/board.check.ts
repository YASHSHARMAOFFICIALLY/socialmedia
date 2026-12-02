// Run: npx tsx src/dashboard/board.check.ts  (no frontend test runner; same style as lib/*.check.ts)
import assert from "node:assert/strict";
import { buildBoard, platformName, type CalendarEvent } from "./board";

const event = (over: Partial<CalendarEvent>): CalendarEvent => ({
  id: crypto.randomUUID(),
  postId: "p1",
  accountName: "acct",
  platform: "x",
  status: "scheduled",
  at: "2026-12-05T10:00:00.000Z",
  title: null,
  preview: "Launch day",
  ...over,
});

const board = buildBoard(
  {
    truncated: false,
    unscheduledDrafts: [
      { postId: "d1", title: null, preview: null, createdAt: "2026-12-01T00:00:00Z" },
      { postId: "r1", title: "Needs a look", preview: null, createdAt: "2026-12-01T00:00:00Z" },
    ],
    events: [
      // One post to two networks: one card, both networks, earliest time.
      event({ platform: "x", at: "2026-12-05T10:00:00.000Z" }),
      event({ platform: "linkedin", at: "2026-12-05T09:00:00.000Z" }),
      // Same post failed on one network earlier: separate card in Published, failure counted.
      event({ id: "job-bsky", platform: "bluesky", status: "failed", at: "2026-11-30T10:00:00.000Z" }),
      event({ postId: "p2", platform: "threads", status: "published", at: "2026-12-01T10:00:00.000Z" }),
      // Cancelled destinations never show.
      event({ postId: "p3", status: "cancelled" }),
    ],
  },
  [{ id: "req1", post_id: "r1", title: "Needs a look", preview: "", created_at: "2026-12-01T00:00:00Z" }],
);

assert.deepEqual(board.draft.map((c) => c.text), ["Untitled post"]);
assert.deepEqual(board.review.map((c) => c.text), ["Needs a look"]);
assert.deepEqual(board.review.map((c) => c.postId), ["r1"], "card points at the post, not the request");
assert.equal(board.scheduled.length, 1);
assert.deepEqual(board.scheduled[0].networks, ["X", "LinkedIn"]);
assert.equal(board.scheduled[0].at, "2026-12-05T09:00:00.000Z");
assert.deepEqual(board.published.map((c) => c.postId), ["p2", "p1"], "newest first");
assert.deepEqual(board.published.find((c) => c.postId === "p1")?.failedJobs, ["job-bsky"]);
assert.ok(!Object.values(board).flat().some((c) => c.postId === "p3"), "cancelled hidden");
assert.equal(board.scheduled[0].cancellable, true, "scheduled destinations can be cancelled");
const due = buildBoard({ truncated: false, unscheduledDrafts: [], events: [event({ postId: "p9", status: "pending" })] }, []);
assert.equal(due.scheduled[0].cancellable, false, "pending = already due, too late to cancel");
assert.equal(platformName("facebook"), "Facebook");

console.log("board ok");
