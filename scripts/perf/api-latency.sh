#!/usr/bin/env bash
# API latency probe: TTFB per endpoint, N calls each, prints p50/p95/min/max.
# Usage: scripts/perf/api-latency.sh [N] [extra curl args, e.g. -H "Cookie: ..."]
# Read-only: GET requests only. Compare against the bare Cloudflare round trip (first row).
set -euo pipefail
N="${1:-10}"; shift || true
API="${API:-https://api.postrally.app}"
ENDPOINTS=(
  "https://postrally.app/cdn-cgi/trace"
  "$API/cdn-cgi/trace"
  "$API/health/live"
  "$API/health/ready"
  "$API/api/auth/get-session"
  "$API/openapi.json"
  "$API/.well-known/oauth-protected-resource/mcp"
  "$API/platforms"
)
[ -n "${EXTRA_ENDPOINTS:-}" ] && read -r -a more <<< "$EXTRA_ENDPOINTS" && ENDPOINTS+=("${more[@]}")

stats() { sort -n | awk '{a[NR]=$1} END {
  p50=a[int((NR+1)/2)]; i=int(NR*0.95+0.5); if(i<1)i=1; if(i>NR)i=NR;
  printf "%7.0f %7.0f %7.0f %7.0f", p50*1000, a[i]*1000, a[1]*1000, a[NR]*1000 }'; }

printf "%-62s %6s %7s %7s %7s %7s\n" endpoint status p50ms p95ms minms maxms
for url in "${ENDPOINTS[@]}"; do
  times=""; code=""
  for _ in $(seq "$N"); do
    out=$(curl -s -o /dev/null -w "%{http_code} %{time_starttransfer}" "$@" "$url")
    code=${out% *}; times+="${out#* }"$'\n'
  done
  printf "%-62s %6s %s\n" "${url#https://}" "$code" "$(printf "%s" "$times" | stats)"
done
