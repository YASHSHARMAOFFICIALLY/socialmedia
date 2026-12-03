// Core Web Vitals lab run: Pixel 7 viewport, 4x CPU slowdown, 150 ms RTT / 1.6 Mbps down / 750 kbps up.
// One page (one tab) at a time. Prints a table and writes JSON next to this file (cwv-results.json).
// Usage: node scripts/perf/cwv-lab.mjs [path ...]
//   BASE=https://postrally.app (default) | http://localhost:3000   RUNS=3 (median of runs)   TAP=1 (measure INP)
//   BLOCK=regex   aborts matching requests (attribution: rerun with one script blocked, compare blocking time)
import { chromium, devices } from "playwright";
import { writeFileSync } from "node:fs";

const BASE = process.env.BASE ?? "https://postrally.app";
const RUNS = Number(process.env.RUNS ?? 3);
const DEFAULT_PATHS = ["/", "/pricing", "/vs/buffer", "/channels/x", "/integrations/claude", "/login", "/signup"];
const paths = process.argv.slice(2).length ? process.argv.slice(2) : DEFAULT_PATHS;

const NETWORK = {
  offline: false,
  latency: 150,
  downloadThroughput: (1.6 * 1024 * 1024) / 8,
  uploadThroughput: (750 * 1024) / 8,
};

// Runs in the page before any script: records LCP, long tasks, and event timing (for INP).
const OBSERVERS = () => {
  window.__perf = { lcp: null, longTasks: [], events: [] };
  new PerformanceObserver((list) => {
    for (const entry of list.getEntries()) {
      const el = entry.element;
      const label = el ? `${el.tagName}${el.className ? "." + String(el.className).split(" ")[0] : ""}` : entry.url;
      window.__perf.lcp = { time: entry.startTime, element: label, size: entry.size };
    }
  }).observe({ type: "largest-contentful-paint", buffered: true });
  new PerformanceObserver((list) => {
    for (const entry of list.getEntries()) {
      window.__perf.longTasks.push({ start: entry.startTime, duration: entry.duration });
    }
  }).observe({ type: "longtask", buffered: true });
  new PerformanceObserver((list) => {
    for (const entry of list.getEntries()) {
      window.__perf.events.push({ name: entry.name, duration: entry.duration });
    }
  }).observe({ type: "event", buffered: true, durationThreshold: 16 });
};

function blockingTime(tasks, from, to) {
  let total = 0;
  for (const t of tasks) {
    const end = t.start + t.duration;
    if (end <= from || t.start >= to) {
      continue;
    }
    total += Math.max(0, t.duration - 50);
  }
  return Math.round(total);
}

const step = (msg) => process.stderr.write(`  ${new Date().toISOString().slice(11, 19)} ${msg}\n`);

async function measureOnce(browser, path) {
  step(`${path}: open`);
  const context = await browser.newContext({ ...devices["Pixel 7"] });
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  await cdp.send("Network.enable");
  await cdp.send("Network.emulateNetworkConditions", NETWORK);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  await page.addInitScript(OBSERVERS);
  if (process.env.BLOCK) {
    const blocked = new RegExp(process.env.BLOCK);
    await page.route((url) => blocked.test(url.href), (route) => route.abort());
  }

  const bytes = { script: 0, document: 0, font: 0, image: 0, stylesheet: 0, other: 0 };
  const thirdParty = new Set();
  cdp.on("Network.loadingFinished", (e) => {
    const type = requestTypes.get(e.requestId) ?? "other";
    const key = type in bytes ? type : "other";
    bytes[key] += e.encodedDataLength;
  });
  const requestTypes = new Map();
  cdp.on("Network.responseReceived", (e) => {
    requestTypes.set(e.requestId, e.type.toLowerCase());
    const host = new URL(e.response.url).host;
    if (!host.endsWith("postrally.app") && !host.startsWith("localhost") && !e.response.url.startsWith("data:")) {
      thirdParty.add(host);
    }
  });

  const start = Date.now();
  const response = await page.goto(BASE + path, { waitUntil: "load", timeout: 90_000 });
  const loadMs = Date.now() - start;
  step(`${path}: load event after ${loadMs} ms`);
  await page.waitForTimeout(3000);

  const nav = await page.evaluate(() => {
    const n = performance.getEntriesByType("navigation")[0];
    const fcp = performance.getEntriesByName("first-contentful-paint")[0];
    return { ttfb: n.responseStart, fcp: fcp?.startTime ?? null, domLoad: n.domContentLoadedEventEnd, load: n.loadEventEnd };
  });

  let inp = null;
  if (process.env.TAP !== "0") {
    // A real tap on the first visible button or link in the viewport, then read the event duration.
    const target = page.locator("main button:visible, header button:visible, main a:visible").first();
    if (await target.count()) {
      await target.tap({ noWaitAfter: true, trial: false }).catch(() => {});
      await page.waitForTimeout(1000);
      const events = await page.evaluate(() => window.__perf.events);
      inp = events.length ? Math.round(Math.max(...events.map((e) => e.duration))) : 0;
    }
  }

  step(`${path}: tap done (inp ${inp})`);
  const perf = await page.evaluate(() => window.__perf);
  const html = await response.text();
  const inlineRsc = [...html.matchAll(/<script>self\.__next_f\.push\((.*?)\)<\/script>/gs)]
    .reduce((sum, m) => sum + m[1].length, 0);
  await context.close();
  return {
    path,
    status: response.status(),
    ttfb: Math.round(nav.ttfb),
    fcp: Math.round(nav.fcp ?? 0),
    lcp: Math.round(perf.lcp?.time ?? 0),
    lcpElement: perf.lcp?.element ?? "-",
    tbtBeforeLoad: blockingTime(perf.longTasks, 0, nav.load),
    tbtAfterLoad: blockingTime(perf.longTasks, nav.load, Infinity),
    longestTask: Math.round(Math.max(0, ...perf.longTasks.map((t) => t.duration))),
    inp,
    loadMs,
    jsKB: Math.round(bytes.script / 1024),
    htmlKB: Math.round(bytes.document / 1024),
    htmlRawKB: Math.round(html.length / 1024),
    rscInlineKB: Math.round(inlineRsc / 1024),
    inlineSvgs: (html.match(/<svg/g) ?? []).length,
    fontKB: Math.round(bytes.font / 1024),
    imgKB: Math.round(bytes.image / 1024),
    thirdParty: [...thirdParty].join(" "),
  };
}

const median = (values) => {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)];
};

const browser = await chromium.launch({ channel: process.env.CHANNEL ?? "chrome", headless: true });
const results = [];
for (const path of paths) {
  const runs = [];
  for (let i = 0; i < RUNS; i++) {
    runs.push(await measureOnce(browser, path));
  }
  const byLcp = [...runs].sort((a, b) => a.lcp - b.lcp);
  const mid = byLcp[Math.floor(byLcp.length / 2)];
  results.push({
    ...mid,
    tbtBeforeLoad: median(runs.map((r) => r.tbtBeforeLoad)),
    tbtAfterLoad: median(runs.map((r) => r.tbtAfterLoad)),
    inp: runs[0].inp === null ? null : median(runs.map((r) => r.inp ?? 0)),
    lcpRuns: runs.map((r) => r.lcp).join("/"),
  });
}
await browser.close();

const { thirdParty: _tp, ...first } = results[0] ?? {};
console.table(results.map(({ thirdParty, ...r }) => r), Object.keys(first));
for (const r of results) {
  console.log(`${r.path} third-party: ${r.thirdParty || "none"}`);
}
writeFileSync(new URL("./cwv-results.json", import.meta.url), JSON.stringify({ base: BASE, at: new Date().toISOString(), results }, null, 2));
process.exit(0);
