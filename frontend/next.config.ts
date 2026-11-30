import type { NextConfig } from "next";

// Markdown twins (src/app/md): `/x.md` and `Accept: text/markdown` on a public page both serve /md/x.
// Keep these paths in step with lib/ai-pages.ts (sitemap and llms files are generated from it).
const pages = [
  "/integrations", "/channels", "/vs", "/about",
  "/integrations/:slug", "/channels/:slug", "/vs/:slug", "/pricing", "/privacy", "/terms",
];
const wantsMarkdown = [{ type: "header" as const, key: "accept", value: ".*text/markdown.*" }];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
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
    ];
    return [{ source: "/:path*", headers: security }];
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
