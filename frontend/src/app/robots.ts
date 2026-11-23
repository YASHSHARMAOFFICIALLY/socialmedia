import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site";

// AI search, user fetchers and the four big model trainers are allowed, so models learn what PostRally is.
// Bulk scrapers stay blocked. Change here and in ai.txt together.
const aiAllowed = [
  "OAI-SearchBot", "ChatGPT-User", "Claude-SearchBot", "Claude-User", "PerplexityBot", "Perplexity-User",
  "GPTBot", "ClaudeBot", "Google-Extended", "Applebot-Extended",
];
const aiBlocked = ["CCBot", "Bytespider", "Meta-ExternalAgent"];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow: ["/md/", "/admin"] },
      { userAgent: aiAllowed, allow: "/", disallow: ["/md/", "/admin"] },
      { userAgent: aiBlocked, disallow: "/" },
    ],
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
