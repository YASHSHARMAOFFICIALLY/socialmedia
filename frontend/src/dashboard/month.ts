// Month grid maths for the calendar, on plain "YYYY-MM" / "YYYY-MM-DD" strings so time zones never shift a day.
// Weeks start on Monday. Pure, so month.check.ts can test it.

export type DayCell = { date: string; inMonth: boolean };

const pad = (n: number) => String(n).padStart(2, "0");

function isoDay(d: Date): string {
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
}

/** "2026-12" + 1 -> "2027-01". */
export function shiftMonth(month: string, delta: number): string {
  const [year, mon] = month.split("-").map(Number);
  const d = new Date(Date.UTC(year, mon - 1 + delta, 1));
  return isoDay(d).slice(0, 7);
}

/** Whole weeks (Mon to Sun) covering the month; days outside it are marked so the grid can dim them. */
export function monthCells(month: string): DayCell[][] {
  const [year, mon] = month.split("-").map(Number);
  const first = new Date(Date.UTC(year, mon - 1, 1));
  const mondayOffset = (first.getUTCDay() + 6) % 7;
  const cursor = new Date(Date.UTC(year, mon - 1, 1 - mondayOffset));

  const weeks: DayCell[][] = [];
  do {
    const week: DayCell[] = [];
    for (let i = 0; i < 7; i++) {
      const date = isoDay(cursor);
      week.push({ date, inMonth: date.startsWith(month) });
      cursor.setUTCDate(cursor.getUTCDate() + 1);
    }
    weeks.push(week);
  } while (isoDay(cursor).startsWith(month));
  return weeks;
}

/** Today's date in the browser's zone, as "YYYY-MM-DD" (en-CA formats dates that way). */
export function localToday(): string {
  return new Intl.DateTimeFormat("en-CA").format(new Date());
}
