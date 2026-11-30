# Performance audit, 2026-11-30

Branch `seo-guides-ai-readable` (HEAD 7e304f3). Production was only read: GET requests, and SQL inside `BEGIN READ ONLY`.
Every number below comes from a script in `scripts/perf/`; `scripts/perf/run-all.sh` reruns all of them.

| Script | What it measures |
|---|---|
| `scripts/perf/api-latency.sh [N]` | TTFB p50/p95/min/max per endpoint on prod (plus signed-in rows with `-H "Cookie: …"`) |
| `backend/scripts/perf-query-count.ts` | The real app on in-process Postgres (PGlite): SQL statements per request, and **serial round trips** (each statement is delayed 50 ms; wall time / 50 = statements on the critical path) |
| `scripts/perf/db-stats.mjs` | Prod Neon over WebSocket, read-only: table/index stats, settings, `request_metrics` (server-side latency per route) |
| `scripts/perf/cwv-lab.mjs` | Playwright, Pixel 7, 4x CPU, 150 ms RTT / 1.6 Mbps: LCP + element, blocking time before/after load, INP on a real tap, JS/HTML/RSC/SVG/font bytes. `BASE=` picks prod or a local build |

## The one root cause behind the slow API

The API Worker runs in the Cloudflare data center nearest the caller (`cf-ray: …-SIN`, Singapore, for me). The database is Neon in **aws-us-east-2 (Ohio)** (`wrangler hyperdrive get`: origin `ep-small-lake-be4sd7oc.c-9.us-east-2.aws.neon.tech`). `wrangler.jsonc` has no `placement`. So **every SQL statement is one Singapore → Ohio round trip**:

- `/health/ready` runs `SELECT 1` and reports its own time: **229–270 ms** (5 calls). Prod `request_metrics`: mean 279 ms server-side.
- `SELECT 1` from my laptop to the same database over WebSocket: 270–290 ms. Same distance, same cost.
- The data is tiny (largest table `request_metrics`, 303 rows; 5 users), so query execution is ~0 ms. Indexes are not the problem today.

Model: **prod latency ≈ 430 ms (bare Cloudflare round trip) + serial statements × ~240 ms**. Checked against prod:

| Endpoint | Serial statements | Predicted | Measured p50 |
|---|---|---|---|
| `/health/ready` | 1 | 670 ms | 722 ms |
| `get-session` without cookie | 2 | 910 ms | 972 ms |
| `get-session` with cookie | 4 | 1390 ms | not measured (needs a prod cookie: `COOKIE=… run-all.sh`) |

Better Auth's database rate limiter (`rateLimit.storage: "database"`) is on in prod and off in tests (`NODE_ENV=test`), so tests never showed its 2 extra round trips (SELECT + INSERT/UPDATE `rateLimit`) on **every** `/api/auth/*` call, including `get-session`.

## 1. API latency by endpoint

Prod, 12 calls each, from my network (bare round trip 427 ms p50):

| Endpoint | p50 | p95 | min | max | Excess over baseline | Cause (evidence) |
|---|---|---|---|---|---|---|
| `api…/cdn-cgi/trace` (baseline) | 427 | 546 | 410 | 572 | 0 | |
| `/health/live` | 566 | 858 | 436 | 1162 | +140 | 0 DB statements. Max 1162 = cold isolate: 5.07 MB bundle (1.03 MB gzip), 158 ms startup CPU locally (`wrangler check startup`), then `buildDeps` + `createApp` on first request |
| `/health/ready` | 722 | 1365 | 633 | 1577 | +295 | 1 statement ≈ 240 ms Singapore → Ohio |
| `/api/auth/get-session` (no cookie) | 972 | 1874 | 878 | 2384 | +545 | 2 statements, both the DB rate limiter |
| `/openapi.json` | 561 | 673 | 478 | 719 | +134 | no DB; spec built per request |
| CORS preflight `OPTIONS /api/auth/sign-in/email` | 568 | 803 | 393 | 803 | +140 | no `Access-Control-Max-Age`, so Chrome re-asks every 5 s |

Server-side times from prod `request_metrics` (since 2026-11-15): `/api/auth` 200: 65 calls, **mean 797 ms, 32 of 65 over 1 s**; `/api/auth` 302 (Google/Microsoft callbacks): 8 calls, **mean 2984 ms**; `/admin/ops` 647 ms; `/billing/plans` (401) 701 ms.

Signed-in endpoints (statement counts are exact; prod time is the model's prediction until measured with a cookie):

| Endpoint | Statements | Serial | Predicted from Asia | Main cost |
|---|---|---|---|---|
| sign-in (email) | 5 | 8 | 2.1 s + preflight | rate limiter 2, user, account, session insert; ~150 ms password hash |
| workspaces list | 3 | 3 | 1.15 s | session + user (Better Auth) on every request |
| workspace / accounts / posts / publications | 4 | 4 | 1.4 s | + membership check |
| calendar month, notifications | 5 | 5 | 1.6 s | |
| billing | 10 | 7 | 2.1 s | entitlements read one by one |
| analytics overview (60 d and 366 d alike) | 12 | 5 | 1.6 s | 7 queries in `Promise.all`; `metric_definitions` read **2×** |
| analytics compare platforms | 13 | 8 | 2.35 s | `metric_definitions` read **3×** |
| analytics trends / top-posts | 7 / 6 | 7–8 | 2.1–2.35 s | |
| insights | 15 | 4–5 | 1.5 s | well parallelised |
| **schedule post, 2 destinations** | **24** | **22** | **5.7 s** | one INSERT per row in a loop; `SELECT … FROM workspaces FOR UPDATE` held for the last ~13 statements (~3 s) |
| OAuth connect start | not run | | | rate limiter + session + membership, then a platform URL |

Publish-now uses the same transaction as schedule. Not measured on prod (writes).

## 2. Database

| Check | Result | Evidence |
|---|---|---|
| Query execution time | negligible | ≤303 rows in any table; `pg_stat_statements` is not installed (creating it is a write, skipped) |
| Distance to the Worker | **the bottleneck** | 230–270 ms per statement from SIN |
| Connections | one `pg.Client` per statement through Hyperdrive (`hyperdriveDb`), caching off (needed, see wrangler.jsonc) | connect is cheap: whole `SELECT 1` ≈ 1 RTT |
| Better Auth via Kysely | every statement opens its own `db.session()` | 4 sessions for one get-session |
| Queries in loops inside transactions | `sweeper.ts:84,94,101`, `scheduling.service.ts:75,91`, `campaign.service.ts:65`, `notification.service.ts:70`, `collect.ts:54`, publish/schedule job inserts | each iteration = 240 ms while the transaction is open |
| Lock held during network calls | no: adapters run with no transaction open (architecture.md) | but the schedule transaction holds `workspaces FOR UPDATE` for ~3 s of DB round trips, which serializes all scheduling in one workspace |
| Compute auto-suspend | never suspends in practice | cron runs every minute and touches the DB; `worker_heartbeats` idx_scan 19,824 ≈ minutes since stats reset |
| Missing indexes | none found at this size | `test/reliability.test.ts` already checks an index path for every statement; seq scans on `mcp_*`/`oauth_states` are on empty tables |
| `rateLimit` table | 190 seq scans, 858 index scans for 1 row | Better Auth limiter traffic |

Neon MCP tools could not be used: the prod project is not in the account the Neon MCP is connected to.

## 3. MCP server and CLI

| Tool (through `POST /mcp`) | Statements | Serial | Predicted from Asia | Response |
|---|---|---|---|---|
| `list_social_accounts` | 11 | 12 | 3.3 s | 1.7 KB |
| `get_analytics_overview` | 21 | 15 | 4.0 s | 2.0 KB |
| `get_top_posts` | 15 | 16–17 | 4.4 s | 0.6 KB |
| `list_recent_posts` | 11 | 12 | 3.3 s | 0.5 KB |

Gate before a tool runs: 2 rate-limit upserts (per IP and per credential), grant/token lookup, `UPDATE mcp_grants last_used_at`, membership, subscription + plan + entitlements (3), **membership again**, and an `audit_logs` insert after. That is 9–10 statements before and after any tool, all sequential. `get_analytics_overview` reads membership 3× and `metric_definitions` 2×. Response sizes are small (test data; real accounts will be larger).
CLI: `postrally mcp status` 1.1–1.3 s warm via `tsx` (2.35 s cold); importing both MCP SDKs alone is 0.2–0.35 s. The CLI is not published, so `npx -y postrally` time is unknown.

## 4. Analytics

| Check | Result |
|---|---|
| Read cache | `CACHE` KV is **not bound** in `wrangler.jsonc` (commented out), so the cache is a per-isolate `Map`; cache hits are rare across isolates. Even on a hit, `analytics_versions` is read first (1 round trip) |
| 30/90/366-day ranges | same statement count (12) and same serial depth; aggregation is in SQL (`DISTINCT ON`, aggregates table) |
| Collection | prod has 0 analytics targets, so sweep duration and fan-out could not be measured. Idle sweep: 5 statements, 3 serial |
| Overlap with publishing | publishing sweep runs first and alone, then the rest in parallel (worker.ts) |

## 5. Cron, queues, publishing

One idle cron tick (every minute): heartbeat 1, publishing sweep 9 statements (5–6 serial), then in parallel analytics 3, notifications 5–7, recurring 2, reports/webhooks/competitors 1 each. About **12 serial round trips ≈ 2.9 s wall time per minute** from wherever cron runs, ~32 statements/minute. Wall time, not CPU, so no Workers limit risk. Prod has 0 publishing jobs, so retry storms and real sweep times could not be measured. At volume, the sweeper's per-row loops cost 240 ms per due job.

## 6. Frontend

**Production is two commits behind this branch** (f40620f, 7e304f3 not deployed: prod HTML still has `<p class="hero-in`; `/guides` returns 404). So I ran the lab twice.

Lab, median of 3 runs (Pixel 7, 4x CPU, 150 ms / 1.6 Mbps). Prod:

| Page | LCP | LCP element | Blocking before / after load | Longest task | INP (tap) | JS KB | HTML raw KB | RSC inline KB | SVGs |
|---|---|---|---|---|---|---|---|---|---|
| `/` | **6800** (5196–7240) | `P.hero-in` | 462 / **1151** | 479 | 128 | 375 | 415 | 240 | 105 |
| `/pricing` | 2832 | `P.mt-6` | 161 / 133 | 211 | 72 | 224 | 183 | 114 | 36 |
| `/vs/buffer` | 2468 | `P.mt-6` | 196 / 331 | 452 | 48 | 286 | 201 | 132 | 33 |
| `/channels/x` | 2480 | `P.mt-6` | 152 / 366 | 288 | 56 | 255 | 191 | 125 | 35 |
| `/integrations/claude` | 2248 | `P.mt-6` | 161 / 334 | 375 | 48 | 286 | 196 | 128 | 34 |
| `/login` | 2588 | `P.mt-3` | 155 / 394 | 356 | 64 | 278 | 64 | 55 | 3 |
| `/signup` | 1912 | `H1` | 149 / 342 | 286 | 56 | 250 | 64 | 55 | 3 |

Branch build (`next build && next start`, same lab):

| Page | LCP | LCP element | Blocking before / after load | Longest task | INP | JS KB |
|---|---|---|---|---|---|---|
| `/` | **1492** | `P.hero-rise` | 247 / **831** | 297 | 56 | 357 |
| `/pricing` | 1204 | `P.mt-6` | 226 / 197 | 276 | 104 | 226 |
| `/vs/buffer` | 1312 | | 258 / 510 | 306 | 56 | 375 |
| `/channels/x` | 1240 | | 332 / 521 | 438 | 64 | 343 |
| `/guides` | 1248 | | 156 / 585 | 509 | 64 | 340 |
| `/guides/schedule-x-threads` | 1256 | | 332 / 576 | 497 | 64 | 340 |
| `/guides/schedule-linkedin-posts` | 1056 | | 149 / 279 | 233 | 64 | 367 |
| `/login` | 1036 | | 143 / 682 | 356 | 56 | 362 |
| `/signup` | 1040 | | 143 / 207 | 271 | 56 | 235 |

Local TTFB (320–510 ms) lacks the Cloudflare hop, so add ~100 ms for prod.

| Finding | Evidence |
|---|---|
| Deploying the branch fixes LCP | home 6.8 s → 1.5 s; other pages 1.9–2.8 s → 1.0–1.3 s |
| Blocking after load is the remaining INP risk | home 831 ms, `/login` 682 ms, guides ~580 ms; longest tasks 230–510 ms. A tap during that window waits. Lab INP on a tap after 3 s is 48–128 ms (good) |
| Largest shared JS | react-dom + Next runtime 73 KB br, router 46 KB br, lucide 17 KB, base-ui 13 KB, tailwind-merge 11 KB br (149 KB raw), stageshow demos 10 + 9 KB. A 41 KB br core-js chunk is `noModule` (modern browsers skip it) |
| RSC payload | 55–242 KB of inline payload, ~60% of the HTML; home 105 inline SVGs |
| Fonts | 186 KB on home/pricing/login, 79–102 KB elsewhere |
| Third parties | none during load (Clarity loads after load, as designed) |
| HTML TTFB on prod | 0.41–0.60 s normally; 2 of 15 calls to `/channels/x` took 2.0–2.3 s (cold isolate or cache miss) |
| Auth flow | submit → signed-in ≈ preflight (0.4–0.8 s) + sign-in (≈2.1 s predicted) + next page's get-session (≈1.4 s) ≈ **4 s from Asia**. Signed-out visitors no longer call get-session (hint cookie in `lib/session.ts`) |

## Top 10 fixes, ranked by measured impact ÷ effort

| # | Fix | Expected effect (from the numbers above) | Effort | Check with |
|---|---|---|---|---|
| 1 | **Deploy the frontend branch** (no code change) | home LCP 6.8 → 1.5 s lab; all pages ≤1.3 s | none; needs your go-ahead (I may not deploy) | `cwv-lab.mjs` on prod |
| 2 | **Run the API Worker next to the database**: `"placement": { "region": "aws:us-east-2" }` in `backend/wrangler.jsonc` | each statement 240 ms → a few ms; requests pay one extra trip to Ohio instead. get-session ~1.4 → ~0.7 s, schedule ~5.7 → ~0.8 s, MCP tools ~3–4 s → ~0.8 s. DB-free routes (`/health/live`, `/openapi.json`) get ~+200 ms from Asia | 1 line + deploy | `api-latency.sh`, `cf-placement` header |
| 3 | Skip Better Auth's DB rate limiter on `/get-session` (`customRules: { "/get-session": false }`); keep it on sign-in/sign-up | −2 of 4 statements on every get-session | 1 line + test | `perf-query-count.ts` row "get-session" 4 → 2 |
| 4 | `Access-Control-Max-Age: 7200` on CORS (`cors({ maxAge })`) | removes the 0.4–0.8 s preflight from repeat cross-origin POSTs | 1 line | `curl -X OPTIONS` header |
| 5 | Better Auth `session.cookieCache` (signed cookie, e.g. 5 min) | −2 statements on every signed-in request and get-session. **Trade-off: a revoked session keeps working up to maxAge.** Your call | small | query count 4 → 2 on authed routes |
| 6 | MCP gate: one membership check per call, one combined entitlement query, one rate-limit statement for both keys, audit insert via `waitUntil` | 11–21 → ~5–12 statements per tool | medium | query-count MCP rows |
| 7 | Schedule/publish transaction: multi-row INSERT for jobs/events/outbox, take `FOR UPDATE` last | 22 → ~10 serial; lock held ~3 s → ~0.5 s (before #2) | medium | query-count "schedule" row |
| 8 | Cache `metric_definitions` per isolate (static seed table) | −1 to −2 statements on every analytics request and MCP analytics tool | small | query-count analytics rows |
| 9 | Bind the `CACHE` KV namespace (create + add to wrangler.jsonc) | analytics cache shared across isolates instead of per-isolate `Map` | small, needs a KV namespace (prod change) | hit rate via logs |
| 10 | Home after-load main thread: defer stageshow demo hydration further, trim RSC payload (105 inline SVGs → sprite or CSS) | after-load blocking 831 ms → target <200 ms; HTML 416 KB → <200 KB | medium-large | `cwv-lab.mjs` |

Smaller, measured but low impact now: sweeper per-row loops (scale only), 5 MB API bundle cold start (~+600 ms on a cold isolate), tailwind-merge in the shared chunk (11 KB br), fonts 186 KB on some pages.

## Not measured (and why)

- Signed-in prod endpoints and OAuth connect start: need a session cookie. Run `COOKIE=… WS=… scripts/perf/run-all.sh`.
- Sign-in, publish, schedule on prod: writes. Counted locally instead.
- `wrangler tail` timing logs: not needed once statement counts matched prod times; available for after-fix checks.
- Neon slow-query list / EXPLAIN: prod project not in the Neon MCP account and `pg_stat_statements` not installed. Data volume makes this moot today.
- Analytics collection and publishing sweep durations under load: prod has 0 targets and 0 jobs.
