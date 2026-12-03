import type { NextConfig } from "next";

// Markdown twins (src/app/md): `/x.md` and `Accept: text/markdown` on a public page both serve /md/x.
// Keep these paths in step with lib/ai-pages.ts (sitemap and llms files are generated from it).
const pages = [
  "/integrations", "/channels", "/vs", "/guides", "/about",
  "/integrations/:slug", "/channels/:slug", "/vs/:slug", "/guides/:slug", "/pricing", "/privacy", "/terms",
];
// Markdown only when text/markdown comes first in Accept and is not down-weighted (no q, or q=1).
// Anything else (*/*, text/html first, a missing header) gets HTML, so browsers, curl and link
// previews never see markdown. Next.js anchors this regex (^...$).
// ponytail: no full q-value parsing; that needs middleware on every request. A client that lists
// markdown second with a higher q gets HTML, which is the safe miss.
const wantsMarkdown = [
  {
    type: "header" as const,
    key: "accept",
    value: "\\s*text/markdown\\s*(;\\s*q=1(\\.0+)?\\s*)?(,.*)?",
  },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    // Next's legacy polyfills, not needed by its own supported browsers. See src/lib/no-polyfills.ts.
    resolveAlias: {
      "next/dist/build/polyfills/polyfill-module": "./src/lib/no-polyfills.ts",
      "../build/polyfills/polyfill-module": "./src/lib/no-polyfills.ts",
    },
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  // http already 301s to https at Cloudflare, so HSTS is safe. No includeSubDomains/preload:
  // those are hard to undo and every subdomain would have to be https forever.
  async headers() {
    const security = [
      { key: "Strict-Transport-Security", value: "max-age=31536000" },
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      // No other site may put these pages in a frame (clickjacking on the dashboard and sign-in forms).
      { key: "X-Frame-Options", value: "DENY" },
      { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
      { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), usb=()" },
    ];
    // Points agents at the site map and usage policy (RFC 8288 describedby). HTML responses only:
    // a config Link header replaces the route's own, and markdown twins need their rel="canonical" one.
    const describedBy = {
      key: "Link",
      value: ['</llms.txt>; rel="describedby"', '</llms-full.txt>; rel="describedby"', '</ai.txt>; rel="describedby"'].join(", "),
    };
    return [
      { source: "/:path*", headers: security },
      { source: "/:path((?!md/)(?!.*\\.md$).*)", missing: wantsMarkdown, headers: [describedBy] },
    ];
  },
  // www served a second indexable copy of the site (Google picked www as canonical for some URLs).
  async redirects() {
    return [{ source: "/:path*", has: [{ type: "host", value: "www.postrally.app" }], destination: "https://postrally.app/:path*", permanent: true }];
  },
  async rewrites() {
    return {
      beforeFiles: [
        { source: "/index.md", destination: "/md" },
        { source: "/:path+.md", destination: "/md/:path+" },
        { source: "/", has: wantsMarkdown, destination: "/md" },
        ...pages.map((source) => ({ source, has: wantsMarkdown, destination: `/md${source}` })),
      ],
    };
  },
};

export default nextConfig;
