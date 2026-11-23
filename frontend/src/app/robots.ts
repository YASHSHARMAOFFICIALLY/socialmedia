import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site";

// AI search, user fetchers and the four big model trainers are allowed, so models learn what PostRally is.
// Bulk scrapers stay blocked. Change here and in ai.txt together.
const aiAllowed = [
  "OAI-SearchBot", "ChatGPT-User", "Claude-SearchBot", "Claude-User", "PerplexityBot", "Perplexity-User",
  "GPTBot", "ClaudeBot", "Google-Extended", "Applebot-Extended",
];
const aiBlocked = ["CCBot", "Bytespider", "Meta-ExternalAgent"];
// /md/ twins are noindex copies; the rest are signed-in or admin screens.
const privateRoutes = ["/md/", "/admin", "/accounts"];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow: privateRoutes },
      { userAgent: aiAllowed, allow: "/", disallow: privateRoutes },
      { userAgent: aiBlocked, disallow: "/" },
    ],
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
