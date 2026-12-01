// Run: npx tsx src/lib/ai-pages.check.ts  (no frontend test runner; same style as safe-next.check.ts)
// Fails when a page route under src/app has no markdown twin in ai-pages.ts and is not on the skip
// list below, so a new public page can't miss /x.md, llms.txt, llms-full.txt and the sitemap.
import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { join, relative } from "node:path";
import { aiPages, renderMd } from "./ai-pages";

// Routes that must never get a markdown twin, with the reason.
const skip: Record<string, string> = {
  "/login": "sign-in form, no content",
  "/signup": "sign-up form, no content",
  "/accounts": "signed-in callback screen",
  "/admin": "admin only",
  "/dashboard": "signed-in app",
};

const appDir = join(__dirname, "..", "app");

function pageRoutes(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) return pageRoutes(full);
    if (entry.name !== "page.tsx") return [];
    const route = "/" + relative(appDir, dir).split("\\").join("/");
    return [route === "/" ? "/" : route.replace(/\/$/, "")];
  });
}

/** "/vs/[slug]" matches "/vs/buffer"; a static route must match exactly. */
function matches(route: string, path: string): boolean {
  const pattern = route.replace(/\[[^\]]+\]/g, "[^/]+");
  return new RegExp(`^${pattern}$`).test(path);
}

const routes = pageRoutes(appDir).map((r) => (r === "/." ? "/" : r));
// A skipped route skips everything under it too (/dashboard covers /dashboard/accounts).
const skipped = (route: string) => Object.keys(skip).some((s) => route === s || route.startsWith(`${s}/`));
const missing = routes.filter((route) => !skipped(route) && !aiPages.some((p) => matches(route, p.path)));
assert.deepEqual(missing, [], `page routes with no markdown twin in ai-pages.ts: ${missing.join(", ")}`);

const leaked = aiPages.filter((p) => Object.keys(skip).some((route) => p.path.startsWith(route)));
assert.deepEqual(leaked.map((p) => p.path), [], "a private route has a markdown twin");

const paths = aiPages.map((p) => p.path);
assert.equal(new Set(paths).size, paths.length, "duplicate path in ai-pages.ts");

for (const page of aiPages) {
  const md = renderMd(page);
  assert.ok(md.startsWith(`# ${page.title}\n`), `${page.path}: markdown must start with its title`);
  assert.ok(!/\]\(\//.test(md), `${page.path}: relative link in markdown; links must be absolute`);
}

console.log(`ai-pages ok: ${routes.length} routes, ${aiPages.length} markdown pages`);
