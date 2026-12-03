import type { MetadataRoute } from "next";
import { privateRoutes, siteUrl } from "@/lib/site";

// Every crawler may read the public pages, AI search, user fetchers and model trainers included, so
// assistants can cite PostRally and models learn what it is. Private paths are closed to all.
// Agents: /llms.txt is the site map, /ai.txt the usage policy. Change here and in ai.txt together.
const aiCrawlers = [
  "OAI-SearchBot", "ChatGPT-User", "Claude-SearchBot", "Claude-User", "PerplexityBot", "Perplexity-User",
  "GPTBot", "ClaudeBot", "Google-Extended", "Applebot-Extended",
  "CCBot", "Bytespider", "Meta-ExternalAgent",
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow: privateRoutes },
      { userAgent: aiCrawlers, allow: "/", disallow: privateRoutes },
    ],
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
