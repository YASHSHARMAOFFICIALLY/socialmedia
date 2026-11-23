import type { MetadataRoute } from "next";

// Web app manifest: name and icons for home-screen installs and the search result favicon.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "PostRally",
    short_name: "PostRally",
    description: "Social media scheduler for 11 networks.",
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#111113",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/logo-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
