import type { Metadata } from "next";

// Open Graph + Twitter card text for one page. Next.js replaces a parent's openGraph object instead of
// merging it (the root opengraph-image.jpg is dropped too), so every page passes its own, image included.
const shareImage = {
  url: "/opengraph-image.jpg",
  width: 1200,
  height: 630,
  alt: "PostRally: write one post and schedule it to 11 social networks",
};

// Also sets this page's `ai-summary` meta (some agents and GEO checkers read it), so a subpage does not
// inherit the homepage's summary from the root layout.
export function shareTags(
  title: string,
  description: string,
  path: string,
): Pick<Metadata, "openGraph" | "twitter" | "other"> {
  return {
    other: { "ai-summary": description },
    openGraph: {
      type: "website",
      siteName: "PostRally",
      locale: "en_US",
      url: path,
      title,
      description,
      images: [shareImage],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [shareImage],
    },
  };
}

/** "15 November 2026" -> "2026-11-15". Parsed as UTC so the build machine's timezone can't shift the day. */
export function isoDay(text: string): string {
  const parsed = new Date(`${text} UTC`);
  return parsed.toISOString().slice(0, 10);
}
