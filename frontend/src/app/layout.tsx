import type { Metadata } from "next";
import { Geist_Mono, Inter, Instrument_Serif } from "next/font/google";
import { ClarityAnalytics } from "@/components/clarity";
import { SmoothScroll } from "@/components/smooth-scroll";
import "./globals.css";
import { siteUrl } from "@/lib/site";
import { shareTags } from "@/lib/seo";

// Fonts (design.md): Instrument Serif for every headline (italic for accent phrases, as Ribbon and TapMac do),
// Inter for body and UI, Geist Mono for code below the fold.
const display = Instrument_Serif({ variable: "--font-display", subsets: ["latin"], weight: "400", style: ["normal", "italic"] });
const body = Inter({ variable: "--font-body", subsets: ["latin"] });
// Not preloaded: mono only appears below the fold, so preloading it competes with the LCP headline.
const code = Geist_Mono({
  variable: "--font-code",
  subsets: ["latin"],
  preload: false,
});

const homeTitle = "PostRally: Social Media Scheduler for 11 Networks";
const homeDescription =
  "Write one post, tailor it for Instagram, X, LinkedIn, YouTube, Threads and 6 more networks, schedule it in any timezone and run it from Claude or ChatGPT.";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: homeTitle,
  description: homeDescription,
  applicationName: "PostRally",
  ...shareTags(homeTitle, homeDescription, "/"),
  other: { "ai-summary": "PostRally is a social media scheduler: write one post, tailor it for 11 networks, schedule it in any timezone, track results, and run it from Claude, ChatGPT or Cursor. Markdown of every page: /llms-full.txt" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable} ${code.variable} antialiased`}>
      <body className="flex min-h-dvh flex-col">
        <ClarityAnalytics />
        <SmoothScroll />
        {children}
      </body>
    </html>
  );
}
