import { describe, it, expect } from "vitest";
import type { Db, Queryable } from "../src/infrastructure/database/db.js";
import request from "supertest";
import { createTestApp, ORIGIN } from "./helpers/app.js";
import { createFakeAdapter, ok } from "./helpers/fake-adapter.js";
import { world } from "./helpers/world.js";

// Every SQL statement is one Worker -> database round trip in production (docs/perf-audit-2026-11-30.md),
// so the statement count of hot paths is a latency budget. NODE_ENV=development turns on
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

describe("round trips", async () => {
  const adapters = ["linkedin", "x"].map((p) => createFakeAdapter(p as "x", () => ok()).adapter);
  const t = await createTestApp(adapters, { wrapDb: countingDb, env: { NODE_ENV: "development" } });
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

  it("publishing to several destinations creates all jobs, events and outbox rows in one statement", async () => {
    const w = await world(t, ["linkedin", "x"]);
    const sql = await statementsFor(() =>
      w.owner.agent.post(`/workspaces/${w.ws}/posts/${w.post}/publish`).set("Origin", ORIGIN).send({}));
    expect(sql.filter((s) => s.includes("INSERT INTO publishing_jobs"))).toHaveLength(1);
    const jobs = await t.db.query<{ n: number; events: number; outbox: number }>(
      `SELECT count(*)::int AS n,
              (SELECT count(*)::int FROM publishing_events e WHERE e.workspace_id = $1) AS events,
              (SELECT count(*)::int FROM outbox_events o WHERE o.workspace_id = $1) AS outbox
       FROM publishing_jobs WHERE workspace_id = $1`, [w.ws]);
    expect(jobs.rows[0]).toEqual({ n: 2, events: 2, outbox: 2 });
  });

  it("metric definitions are read once, not on every analytics request", async () => {
    const w = await world(t, ["x"]);
    const metrics = () => w.owner.agent.get(`/workspaces/${w.ws}/analytics/metrics`);
    await metrics();
    const sql = await statementsFor(metrics);
    expect(sql.filter((s) => s.includes("FROM metric_definitions"))).toEqual([]);
  });

  it("rescheduling several destinations writes their events and outbox rows in one statement each", async () => {
    const w = await world(t, ["linkedin", "x"]);
    const at = (h: number) => new Date(Date.now() + h * 3_600_000).toISOString();
    await w.owner.agent.post(`/workspaces/${w.ws}/posts/${w.post}/schedule`).set("Origin", ORIGIN).send({ scheduledAt: at(5) });
    const sql = await statementsFor(() =>
      w.owner.agent.put(`/workspaces/${w.ws}/posts/${w.post}/schedule`).set("Origin", ORIGIN).send({ scheduledAt: at(8) }));
    expect(sql.filter((s) => s.includes("INSERT INTO publishing_events"))).toHaveLength(1);
    expect(sql.filter((s) => s.includes("INSERT INTO outbox_events"))).toHaveLength(1);
  });
});
