// Run: npx tsx src/dashboard/post-problems.check.ts
import assert from "node:assert/strict";
import { postProblems } from "./post-problems";

const xTooLong = {
  code: "TEXT_TOO_LONG",
  severity: "error",
  message: "Text is 349 characters (approximate); standard accounts allow 280. Set metadata.longPost=true only for Premium accounts",
};

const lines = postProblems({
  issues: [],
  variants: [
    {
      accountName: "PostRally Studio",
      network: "X",
      issues: [xTooLong, { code: "TEXT_TOO_LONG", severity: "warning", message: "only a warning" }],
      publishBlockers: ["Content has validation errors"],
    },
    {
      accountName: "postrally.bsky.social",
      network: "Bluesky",
      issues: [{ code: "TEXT_LONG", severity: "error", message: "Text is 1,312 graphemes; Bluesky allows 300" }],
      publishBlockers: [],
    },
    { accountName: "Brand page", network: "Facebook", issues: [], publishBlockers: ["Platform integration is not configured"] },
    {
      accountName: "Odd",
      network: "YouTube",
      issues: [{ code: "SOMETHING_NEW", severity: "error", message: "Needs a thing. Set metadata.x=1 to skip" }],
      publishBlockers: [],
    },
  ],
});

assert.deepEqual(lines, [
  "PostRally Studio: Too long for X: 349 characters, the limit is 280. Shorten it, or untick X.",
  "postrally.bsky.social: Too long for Bluesky: 1312 characters, the limit is 300. Shorten it, or untick Bluesky.",
  "Brand page: PostRally can't post to Facebook yet. Untick it to post everywhere else.",
  "Odd: Needs a thing.",
]);
assert.ok(!lines.join(" ").includes("metadata"), "no developer hints reach people");

console.log("post-problems ok");
