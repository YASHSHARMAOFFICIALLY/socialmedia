import { aiPages, htmlUrl, renderMd } from "@/lib/ai-pages";
import { isoDay } from "@/lib/seo";
import { footer, productName } from "@/landing/content";

// /llms-full.txt: every page's markdown in one file, in the same order as llms.txt (legal last).
// Prerendered at build time. The date is the newest page date, not the build time: `new Date()`
// here would make the route render on every request.
const order = ["Product", "Guides", "Use it from", "Networks", "Compare", "Legal"];
const softLimit = 500_000;

export function GET() {
  const pages = order.flatMap((s) => aiPages.filter((p) => p.section === s));
  const newest = pages
    .flatMap((p) => (p.lastModified ? [isoDay(p.lastModified)] : []))
    .sort()
    .at(-1);
  const header = [
    `# ${productName}: full content`,
    `> ${footer.description}`,
    `Last updated: ${newest}`,
  ].join("\n");
  const docs = pages.map((p) => `<!-- source: ${htmlUrl(p.path)} -->\n${renderMd(p)}`);
  const body = [header, ...docs].join("\n\n---\n") + "\n";
  if (body.length > softLimit) console.warn(`llms-full.txt is ${body.length} chars, over ${softLimit}`);
  return new Response(body, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800",
    },
  });
}
