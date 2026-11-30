// Counts SQL statements per HTTP request, against the real app on in-process Postgres (PGlite).
// In production every statement is one Worker -> Hyperdrive -> Neon round trip, so the count times the
// measured round trip (scripts/perf/api-latency.sh, /health/ready "ms") predicts the DB part of latency.
// Run: cd backend && npx tsx scripts/perf-query-count.ts   (or scripts/perf/run-all.sh)
import request from "supertest";
import type { Db, Queryable } from "../src/infrastructure/database/db.js";
import { createTestApp, ORIGIN } from "../test/helpers/app.js";
import { world } from "../test/helpers/world.js";
import { createFakeAdapter, ok } from "../test/helpers/fake-adapter.js";

const RTT_MS = 50;
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

type Log = { sql: string; via: string }[];
const log: Log = [];
let recording = false;

function counting(q: Queryable, via: string): Queryable {
  return {
    query: (text, params) => {
      if (!recording) {
        return q.query(text, params);
      }
      log.push({ sql: text.replace(/\s+/g, " ").slice(0, 90), via });
      // Simulated network round trip: wall time / RTT_MS = statements on the critical path.
      return sleep(RTT_MS).then(() => q.query(text, params));
    },
  };
}

function countingDb(db: Db): Db {
  return {
    ...counting(db, "query"),
    tx: (fn) => {
      if (recording) {
        log.push({ sql: "BEGIN (tx)", via: "tx" });
      }
      return db.tx((q) => fn(counting(q, "tx")));
    },
    session: async () => {
      if (recording) {
        log.push({ sql: "CONNECT (session)", via: "session" });
      }
      const s = await db.session();
      return { ...counting(s, "session"), release: s.release };
    },
  };
}

// NODE_ENV=development turns on Better Auth's database rate limiter, as in production.
const adapters = ["linkedin", "x"].map((p) => createFakeAdapter(p as "x", () => ok()).adapter);
const t = await createTestApp(adapters, { wrapDb: countingDb, env: { NODE_ENV: "development" } });
const w = await world(t, ["linkedin", "x"]);
const ws = w.ws;
const agent = w.owner.agent;

const tokenRes = await agent
  .post(`/workspaces/${ws}/mcp/tokens`)
  .send({ name: "perf", scopes: ["accounts:read", "analytics:read", "content:read"], expiresInDays: 1 });
const pat = tokenRes.body?.data?.token as string | undefined;

const range = "from=2026-10-01&to=2026-11-30";
const longRange = "from=2025-12-01&to=2026-11-30";
const GETS: [string, string][] = [
  ["health/live", "/health/live"],
  ["health/ready", "/health/ready"],
  ["get-session (cookie)", "/api/auth/get-session"],
  ["workspaces list", "/workspaces"],
  ["workspace get", `/workspaces/${ws}`],
  ["accounts list", `/workspaces/${ws}/accounts`],
  ["posts list", `/workspaces/${ws}/posts`],
  ["calendar month", `/workspaces/${ws}/calendar?month=2026-11`],
  ["publications", `/workspaces/${ws}/publications`],
  ["notifications", `/workspaces/${ws}/notifications`],
  ["billing", `/workspaces/${ws}/billing`],
  ["analytics overview 60d", `/workspaces/${ws}/analytics/overview?${range}`],
  ["analytics overview 366d", `/workspaces/${ws}/analytics/overview?${longRange}`],
  ["analytics trends", `/workspaces/${ws}/analytics/trends?metric=impressions&${range}`],
  ["analytics compare platforms", `/workspaces/${ws}/analytics/compare/platforms?${range}`],
  ["analytics top-posts", `/workspaces/${ws}/analytics/top-posts?${range}`],
  ["analytics sync-status", `/workspaces/${ws}/analytics/sync-status`],
  ["analytics activity", `/workspaces/${ws}/analytics/activity?${range}`],
  ["insights", `/workspaces/${ws}/insights`],
];

async function measure(name: string, run: () => Promise<{ status: number; text?: string }>) {
  log.length = 0;
  recording = true;
  const start = performance.now();
  const res = await run();
  const wallMs = performance.now() - start;
  recording = false;
  const statements = log.filter((l) => !l.sql.startsWith("CONNECT"));
  const connections = log.filter((l) => l.via !== "tx" && l.via !== "session").length
    + log.filter((l) => l.sql.startsWith("CONNECT") || l.sql.startsWith("BEGIN (tx)")).length;
  const serialRoundTrips = Math.round(wallMs / RTT_MS);
  return { name, status: res.status, bytes: res.text?.length ?? 0, statements: statements.length, connections, serialRoundTrips, log: [...log] };
}

const rows = [];
for (const [name, path] of GETS) {
  rows.push(await measure(name, () => agent.get(path)));
}
rows.push(await measure("get-session (no cookie)", () => request(t.app).get("/api/auth/get-session")));
rows.push(await measure("sign-in email", () =>
  request(t.app)
    .post("/api/auth/sign-in/email")
    .set("Origin", ORIGIN)
    .send({ email: w.owner.email, password: "correct-horse-battery" })));

// Writes run only here, on the in-process database. The post has two destinations (linkedin, x).
rows.push(await measure("schedule post (2 destinations)", () =>
  agent
    .post(`/workspaces/${ws}/posts/${w.post}/schedule`)
    .set("Origin", ORIGIN)
    .send({ scheduledAt: new Date(Date.now() + 86_400_000).toISOString() })));

const MCP_TOOLS: [string, Record<string, unknown>][] = [
  ["list_social_accounts", {}],
  ["get_analytics_overview", {}],
  ["get_top_posts", {}],
  ["list_recent_posts", {}],
];
for (const [tool, args] of MCP_TOOLS) {
  rows.push(await measure(`mcp ${tool}`, () =>
    request(t.app)
      .post("/mcp")
      .set("Authorization", `Bearer ${pat}`)
      .set("Accept", "application/json, text/event-stream")
      .set("Content-Type", "application/json")
      .send({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: tool, arguments: args } })));
}

// One cron tick (worker.ts scheduled()): publishing sweep first, then the other sweeps in parallel.
const engine = t.deps.engine;
const SWEEPS: [string, () => Promise<unknown>][] = [
  ["cron publishing sweep", () => engine.sweep()],
  ["cron analytics sweep", () => engine.analytics.sweep()],
  ["cron reports sweep", () => engine.reports.sweep()],
  ["cron notifications sweep", () => engine.notifications.sweep()],
  ["cron webhooks sweep", () => engine.webhooks.sweep()],
  ["cron competitors sweep", () => engine.competitors.sweep()],
  ["cron billing sweep", () => engine.billing.sweep()],
  ["cron recurring sweep", () => engine.recurring.sweep()],
];
for (const [name, run] of SWEEPS) {
  rows.push(await measure(name, async () => {
    await run();
    return { status: 0 };
  }));
}

console.table(rows.map(({ log: _log, ...r }) => r));
const verbose = process.argv.includes("--verbose");
for (const r of rows) {
  if (verbose || process.argv.includes(r.name)) {
    console.log(`\n# ${r.name}`);
    for (const l of r.log) {
      console.log(`  [${l.via}] ${l.sql}`);
    }
  }
}
await t.close();
