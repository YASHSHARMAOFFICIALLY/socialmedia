#!/usr/bin/env bash
# Points production billing at Dodo live mode.
# Run in your own terminal. Safe to run again. Secrets are typed at wrangler's prompts, never stored.
# Product ids are already mapped to the plan prices in the database.
set -euo pipefail
cd "$(dirname "$0")/.."

echo "Paste the Distora LIVE API key:"
npx wrangler secret put DODO_API_KEY

echo "Paste the signing secret of the PostRally webhook endpoint:"
npx wrangler secret put DODO_WEBHOOK_KEY

printf 'live' | npx wrangler secret put DODO_MODE

echo "Billing now points at Dodo live."
