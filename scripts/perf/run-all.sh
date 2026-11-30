#!/usr/bin/env bash
# Reruns every measurement in docs/perf-audit-2026-11-30.md. Production is only read (GETs, READ ONLY SQL).
# Usage: scripts/perf/run-all.sh            (from the repo root; first time: npm i --prefix scripts/perf)
#   COOKIE="__Secure-better-auth.session_token=..." adds signed-in API rows (copy from your browser).
#   BASE=http://localhost:3100 runs the page lab on a local `next build && next start -p 3100`.
set -euo pipefail
cd "$(dirname "$0")/../.."
OUT="scripts/perf/results/$(date +%Y-%m-%dT%H%M)"
mkdir -p "$OUT"

echo "== 1. API latency (TTFB, 12 calls each)"
if [ -n "${COOKIE:-}" ]; then
  WS="${WS:?set WS to your workspace id when COOKIE is set}"
  API=https://api.postrally.app
  export EXTRA_ENDPOINTS="$API/workspaces $API/workspaces/$WS/accounts $API/workspaces/$WS/posts \
$API/workspaces/$WS/calendar?month=$(date +%Y-%m) $API/workspaces/$WS/analytics/overview \
$API/workspaces/$WS/analytics/top-posts $API/workspaces/$WS/billing"
  scripts/perf/api-latency.sh 12 -H "Cookie: $COOKIE" | tee "$OUT/api.txt"
else
  scripts/perf/api-latency.sh 12 | tee "$OUT/api.txt"
fi

echo "== 2. Statements and serial DB round trips per request (local PGlite)"
(cd backend && npx tsx scripts/perf-query-count.ts) 2>/dev/null | grep -E "^[│┌├└]" | tee "$OUT/queries.txt"

echo "== 3. Production DB snapshot (read-only)"
DATABASE_URL="$(grep ^DATABASE_URL= backend/.env | cut -d= -f2- | tr -d '"')" \
  node scripts/perf/db-stats.mjs | tee "$OUT/db.txt"

echo "== 4. Page lab (Pixel 7, 4x CPU, 150 ms / 1.6 Mbps)"
node scripts/perf/cwv-lab.mjs 2>/dev/null | tee "$OUT/cwv.txt"
cp scripts/perf/cwv-results.json "$OUT/"
echo "Saved to $OUT"
