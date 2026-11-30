// Read-only DB snapshot for the perf audit: pg_stat_statements, table sizes, index use, settings.
// Every statement runs inside a READ ONLY transaction, so it cannot write even by mistake.
// Usage (from repo root; port 5432 is blocked here, so this goes over WebSocket on 443):
//   DATABASE_URL="$(grep ^DATABASE_URL= backend/.env | cut -d= -f2-)" node scripts/perf/db-stats.mjs [section...]
// Sections: statements, calls, tables, indexes, unused, settings, explain (default: all but explain)
import { Pool, neonConfig } from "@neondatabase/serverless";
import ws from "ws";

neonConfig.webSocketConstructor = ws;

const url = process.env.DATABASE_URL;
if (!url) {
  throw new Error("DATABASE_URL is required");
}

const SECTIONS = {
  statements: `
    SELECT round(mean_exec_time::numeric, 2) AS mean_ms,
           round(total_exec_time::numeric) AS total_ms,
           calls,
           rows,
           left(regexp_replace(query, '\\s+', ' ', 'g'), 160) AS query
    FROM pg_stat_statements
    WHERE query NOT ILIKE '%pg_stat_statements%'
    ORDER BY mean_exec_time DESC
    LIMIT 25`,
  calls: `
    SELECT calls,
           round(mean_exec_time::numeric, 2) AS mean_ms,
           round(total_exec_time::numeric) AS total_ms,
           left(regexp_replace(query, '\\s+', ' ', 'g'), 160) AS query
    FROM pg_stat_statements
    ORDER BY calls DESC
    LIMIT 25`,
  tables: `
    SELECT relname AS table,
           n_live_tup AS rows,
           seq_scan,
           idx_scan,
           pg_size_pretty(pg_total_relation_size(relid)) AS size
    FROM pg_stat_user_tables
    ORDER BY n_live_tup DESC
    LIMIT 30`,
  indexes: `
    SELECT relname AS table,
           seq_scan,
           seq_tup_read,
           idx_scan,
           n_live_tup AS rows
    FROM pg_stat_user_tables
    WHERE seq_scan > 0
    ORDER BY seq_tup_read DESC
    LIMIT 20`,
  unused: `
    SELECT relname AS table,
           indexrelname AS index,
           idx_scan,
           pg_size_pretty(pg_relation_size(indexrelid)) AS size
    FROM pg_stat_user_indexes
    WHERE idx_scan = 0
    ORDER BY pg_relation_size(indexrelid) DESC
    LIMIT 20`,
  routes: `
    SELECT route_group,
           status,
           sum(count) AS requests,
           round(sum(sum_ms)::numeric / sum(count)) AS mean_ms,
           min(minute)::date AS since
    FROM request_metrics
    GROUP BY route_group, status
    ORDER BY sum(count) DESC
    LIMIT 30`,
  routeBuckets: `
    SELECT route_group, le_ms, sum(count) AS requests
    FROM request_metrics
    WHERE status < 400
    GROUP BY route_group, le_ms
    ORDER BY route_group, le_ms`,
  settings: `
    SELECT name, setting, unit
    FROM pg_settings
    WHERE name IN ('max_connections', 'shared_buffers', 'work_mem', 'statement_timeout',
                   'idle_in_transaction_session_timeout', 'neon.max_cluster_size')
       OR name LIKE 'pg_stat_statements.%'`,
};

const pool = new Pool({ connectionString: url });

async function readOnly(sql) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN READ ONLY");
    const result = await client.query(sql);
    return result.rows;
  } finally {
    await client.query("ROLLBACK");
    client.release();
  }
}

async function timeRoundTrip() {
  const samples = [];
  for (let i = 0; i < 5; i++) {
    const start = performance.now();
    await pool.query("SELECT 1");
    samples.push(Math.round(performance.now() - start));
  }
  return samples;
}

const wanted = process.argv.slice(2);
const names = wanted.length ? wanted : Object.keys(SECTIONS);

console.log("\n## SELECT 1 round trip from this machine (ms):", (await timeRoundTrip()).join(", "));
for (const name of names) {
  console.log(`\n## ${name}`);
  try {
    console.table(await readOnly(SECTIONS[name]));
  } catch (err) {
    console.log("error:", err.message);
  }
}
await pool.end();
