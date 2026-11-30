import { describe, it, expect } from "vitest";
import type { Db, Queryable } from "../src/infrastructure/database/db.js";
import request from "supertest";
import { createTestApp, ORIGIN } from "./helpers/app.js";

// Every SQL statement is one Worker -> database round trip in production (docs/perf-audit-2026-11-30.md),
// so the statement count of hot auth paths is a latency budget. NODE_ENV=development turns on
// Better Auth's database rate limiter, as in production.
const seen: string[] = [];
let recording = false;
const record = (q: Queryable): Queryable => ({
  query: (text, params) => {
    if (recording) {
      seen.push(text);
    }
    return q.query(text, params);
  },
});
const countingDb = (db: Db): Db => ({
  ...record(db),
  tx: (fn) => db.tx((q) => fn(record(q))),
  session: async () => {
    const s = await db.session();
    return { ...record(s), release: s.release };
  },
});

async function statementsFor(run: () => Promise<unknown>) {
  seen.length = 0;
  recording = true;
  await run();
  recording = false;
  return [...seen];
}

describe("auth round trips", async () => {
  const t = await createTestApp([], { wrapDb: countingDb, env: { NODE_ENV: "development" } });
  const user = await t.newUser("rt");

  it("get-session skips the database rate limiter", async () => {
    const sql = await statementsFor(() => user.agent.get("/api/auth/get-session"));
    expect(sql.filter((s) => s.includes('"rateLimit"'))).toEqual([]);
  });

  it("sign-in is still rate limited in the database", async () => {
    const sql = await statementsFor(() =>
      user.agent.post("/api/auth/sign-in/email").send({ email: user.email, password: "wrong-password-123" }));
    expect(sql.some((s) => s.includes('"rateLimit"'))).toBe(true);
  });

  it("browsers may cache the CORS preflight for 2 hours", async () => {
    const res = await request(t.app)
      .options("/api/auth/sign-in/email")
      .set("Origin", ORIGIN)
      .set("Access-Control-Request-Method", "POST")
      .set("Access-Control-Request-Headers", "content-type");
    expect(res.headers["access-control-max-age"]).toBe("7200");
  });
});
