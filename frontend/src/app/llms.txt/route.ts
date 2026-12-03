import { aiPages, type AiPage } from "@/lib/ai-pages";
import { footer, platforms, productName } from "@/landing/content";
import { plans, trialDays } from "@/landing/pricing";
import { siteUrl } from "@/lib/site";

// /llms.txt (llmstxt.org): a map of the site for AI assistants, built from lib/ai-pages.ts. Links point at
// the markdown twins. Prerendered at build time. Keep in sync with robots.ts and ai.txt.
const sections = ["Product", "Guides", "Use it from", "Networks", "Compare"];

const mdUrl = (p: AiPage) => `${siteUrl}${p.path === "/" ? "/index" : p.path}.md`;
const entry = (p: AiPage) => `- [${p.title}](${mdUrl(p)}): ${p.description}`;

const paidPlans = plans.filter((p) => p.monthly.intl > 0).map((p) => `${p.name} $${p.monthly.intl}`);

const facts = [
  `${productName} supports ${platforms.length} networks: ${platforms.join(", ")}.`,
  `Pricing is per workspace, not per person: a free plan, then ${paidPlans.join(", ")} a month, with a ${trialDays}-day free trial on paid plans.`,
  "Posts can be drafted and scheduled from Claude, ChatGPT and Cursor (remote MCP server), the postrally CLI or the REST API.",
  "An assistant never publishes on its own: publishing needs a confirmation code from a preview.",
].join(" ");

export function GET() {
  const body = [
    `# ${productName}`, "", `> ${footer.description}`, "",
    facts, "",
    ...sections.flatMap((s) => [`## ${s}`, ...aiPages.filter((p) => p.section === s).map(entry), ""]),
    "## Machine-readable",
    `- [Full content](${siteUrl}/llms-full.txt): every page below in one file`,
    `- [Sitemap](${siteUrl}/sitemap.xml)`,
    `- [AI usage policy](${siteUrl}/ai.txt)`,
    `- [MCP server card](${siteUrl}/.well-known/mcp.json): connect an assistant to PostRally`,
    "- [OpenAPI](https://api.postrally.app/openapi.json): the REST API, with interactive docs at https://api.postrally.app/docs",
    "",
    "## Optional",
    ...aiPages.filter((p) => p.section === "Legal").map(entry),
  ].join("\n");
  return new Response(body + "\n", {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=86400",
    },
  });
}
