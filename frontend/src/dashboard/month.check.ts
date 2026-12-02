// Run: npx tsx src/dashboard/month.check.ts
import assert from "node:assert/strict";
import { monthCells, shiftMonth } from "./month";

assert.equal(shiftMonth("2026-12", 1), "2027-01");
assert.equal(shiftMonth("2026-01", -1), "2025-12");

// December 2026 starts on a Tuesday: the grid opens on Monday 30 Nov and ends Sunday 3 Jan.
const dec = monthCells("2026-12");
assert.equal(dec.length, 5);
assert.deepEqual(dec[0][0], { date: "2026-11-30", inMonth: false });
assert.deepEqual(dec[0][1], { date: "2026-12-01", inMonth: true });
assert.equal(dec[4][6].date, "2027-01-03");

// February 2027 starts on a Monday and ends on a Sunday: exactly four weeks, no spill.
const feb = monthCells("2027-02");
assert.equal(feb.length, 4);
assert.ok(feb.flat().every((c) => c.inMonth));

console.log("month ok");
