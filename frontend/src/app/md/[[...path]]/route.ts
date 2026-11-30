import { aiPages, findAiPage, htmlUrl, renderMd } from "@/lib/ai-pages";
import { isoDay } from "@/lib/seo";
import { siteUrl } from "@/lib/site";

// Markdown twin of every public page. Reached via /<path>.md and `Accept: text/markdown` (rewrites in
// next.config.ts); /md/<path> also works. Unknown paths get a markdown 404, never HTML.
export function generateStaticParams() {
  return aiPages.map((p) => ({ path: p.path === "/" ? [] : p.path.slice(1).split("/") }));
}

type Params = { params: Promise<{ path?: string[] }> };

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, HEAD, OPTIONS",
};

function notFoundMd(route: string): Response {
  const body = [
    "# Page not found",
    "",
    `> There is no page at ${siteUrl}${route}.`,
    "",
    `Every page is listed in ${siteUrl}/llms.txt.`,
  ].join("\n");
  return new Response(body + "\n", {
    status: 404,
    headers: {
      ...cors,
      "Content-Type": "text/markdown; charset=utf-8",
      "X-Robots-Tag": "noindex",
    },
  });
}

async function markdown({ params }: Params, withBody: boolean): Promise<Response> {
  const { path } = await params;
  const route = "/" + (path ?? []).join("/");
  const page = findAiPage(route);
  if (!page) return notFoundMd(route);

  const body = renderMd(page) + "\n";
  const canonical = htmlUrl(page.path);
  const headers: Record<string, string> = {
    ...cors,
    "Content-Type": "text/markdown; charset=utf-8",
    "Cache-Control": "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800",
    Vary: "Accept",
    // The HTML page is the canonical, indexed version; this is an alternate for agents.
    "X-Robots-Tag": "noindex, follow",
    "Content-Location": canonical,
    Link: `<${canonical}>; rel="canonical"`,
    // Rough token count (characters / 4) so an agent can budget before reading.
    "X-Markdown-Tokens": String(Math.ceil(body.length / 4)),
  };
  if (page.lastModified) {
    headers["Last-Modified"] = new Date(isoDay(page.lastModified)).toUTCString();
  }
  return new Response(withBody ? body : null, { headers });
}

export function GET(_req: Request, ctx: Params) {
  return markdown(ctx, true);
}

export function HEAD(_req: Request, ctx: Params) {
  return markdown(ctx, false);
}

export function OPTIONS() {
  return new Response(null, { status: 204, headers: { ...cors, "Access-Control-Max-Age": "86400" } });
}
