import type { MetadataRoute } from "next";
import { aiPages } from "@/lib/ai-pages";
import { siteUrl } from "@/lib/site";
import { isoDay } from "@/lib/seo";

// Built from the same list as the markdown pages, so the two cannot drift. .md URLs are deliberately left out.
// No priority: Google ignores it.
export default function sitemap(): MetadataRoute.Sitemap {
  return aiPages.map((p) => ({
    url: p.path === "/" ? siteUrl : `${siteUrl}${p.path}`,
    lastModified: p.lastModified ? isoDay(p.lastModified) : undefined,
  }));
}
