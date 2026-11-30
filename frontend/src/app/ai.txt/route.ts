import { footer, productName } from "@/landing/content";
import { privateRoutes, siteUrl } from "@/lib/site";

// /ai.txt (ai-txt spec v1.1.1 sections): who we are and what AI systems may do with the site.
// Identity matches llms.txt and the Organization JSON-LD (same content.ts fields). Keep in sync with
// robots.ts (scope reads its private paths) and llms.txt.
const lastUpdated = "2026-11-30";

export function GET() {
  const body = [
    `# ai.txt for ${productName}`,
    "# Keep in sync with /robots.txt and /llms.txt.",
    "",
    "[identity]",
    `name: ${productName}`,
    `url: ${siteUrl}`,
    `description: ${footer.description}`,
    `contact: ${siteUrl}/about`,
    "",
    "[permissions]",
    "summarise: allowed",
    "quote: allowed, with attribution",
    "cite: allowed",
    "index: allowed, for search and answers",
    "train: allowed, on public pages",
    "",
    "[restrictions]",
    `- Do not invent quotes, features, prices or reviews for ${productName}.`,
    "- Do not present our content as your own.",
    "- Do not use the signed-in app, the API or anyone's account data without an account and our terms.",
    "- No automated sign-ups.",
    "",
    "[attribution]",
    `Cite as "${productName}" with the canonical HTML URL of the page, for example ${siteUrl}/pricing.`,
    "",
    "[scope]",
    "included: all public pages listed in /llms.txt and /sitemap.xml",
    `excluded: ${privateRoutes.join(", ")}`,
    `markdown: add .md to any public URL, or read ${siteUrl}/llms-full.txt`,
    "",
    "[contact]",
    `${siteUrl}/about`,
    "",
    `Last updated: ${lastUpdated}`,
  ].join("\n");
  return new Response(body + "\n", {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=86400",
    },
  });
}
