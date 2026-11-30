import { footer, productName } from "@/landing/content";
import { siteUrl } from "@/lib/site";

// /.well-known/mcp.json: tells agents where PostRally's remote MCP server is and how to sign in.
// Shaped after the draft MCP server card proposal; the format is not final, so only fields we can
// back with the live server are listed (endpoint, transport, OAuth metadata, backend/docs/mcp.md).
const api = "https://api.postrally.app";

export function GET() {
  const card = {
    serverInfo: { name: "postrally", title: productName, version: "1.0.0" },
    description: footer.description,
    documentationUrl: `${siteUrl}/integrations`,
    transport: { type: "streamable-http", endpoint: `${api}/mcp` },
    authentication: {
      required: true,
      schemes: ["oauth2"],
      protectedResourceMetadata: `${api}/.well-known/oauth-protected-resource`,
    },
  };
  return Response.json(card, {
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Cache-Control": "public, max-age=3600, s-maxage=86400",
    },
  });
}
