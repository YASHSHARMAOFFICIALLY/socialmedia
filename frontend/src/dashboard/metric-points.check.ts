// Run: npx tsx src/dashboard/metric-points.check.ts
import assert from "node:assert/strict";
import { toMetricPoints } from "./metric-points";

const end = Date.parse("2026-12-02T12:00:00Z");
const { segments, data } = toMetricPoints(
  {
    byPlatform: {
      x: [{ bucket: "2026-12-02", value: 5 }, { bucket: "2026-11-30", value: 2 }],
      linkedin: [{ bucket: "2026-12-01", value: null }],
    },
  },
  end,
  3,
);

assert.deepEqual(segments, ["LinkedIn", "X"], "networks sorted by key, shown by name");
assert.deepEqual(data, [
  { date: "2026-11-30", parts: [0, 2] },
  { date: "2026-12-01", parts: [0, 0] },
  { date: "2026-12-02", parts: [0, 5] },
]);
console.log("metric-points ok");
