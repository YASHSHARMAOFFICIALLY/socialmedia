import { Fragment } from "react";
import Link from "next/link";
import { hero, signupLabel } from "../content";
import { gutter } from "../components/layout";
import { NetworkRow } from "../components/network-row";
import { SkyLife } from "../components/sky-life";
import { ComposerDemoSlot } from "../stageshow/composer-demo-slot";

// TapMac/Ribbon-style hero: the hills photo (imageory.in, clouds and wildflowers) settling in
// slowly, with a soft oval of clear sky in the photo's own blue behind the text only, so white text
// reads (measured, see design.md) while the clouds still frame it.
// A two-voice headline whose words rise in
// one by one, and the eleven networks as one quiet row of app icons under the button (floating tags
// outshouted the headline and had no room for Telegram).
// The composer hangs over the bottom edge so the product is visible above the fold: an animated
// stageshow demo (stageshow/composer-demo.tsx) that shows one post going out to three networks.
//
// Storyboard (ms after load):
//    0  photo starts settling (scale 1.06 to 1 over 2.4s)
//    0  headline words rise, one every 35ms
//  400  body copy rises (position only: it is the phone LCP element, so it is visible from first paint)
//  520  button rises
//  640  composer screen rises
//    0  birds glide past every 46s (sky-life.tsx)
//  900  network icons land, one every 55ms (network-row.tsx)
// Words start at once, 35ms apart. LCP is the body copy on phones and the photo on desktop
// (Playwright lab, 2026-11-30), so neither may start invisible.
const TIMING = { firstWord: 0, wordStagger: 35, body: 400, cta: 520, screen: 640 } as const;

export function Hero() {
  let word = 0;
  return (
    <section id="top" aria-labelledby="hero-title" className="relative overflow-x-clip">
      <div className="relative overflow-hidden bg-[#1d66cd]">
        {/* Pre-built WebP files (public/hero, from hero-hills.jpg with cwebp -q 55), not next/image:
            on Workers /_next/image ran the Cloudflare Images transform on every request, 1.0-1.3 s
            before the desktop LCP could paint. The source is 1279px wide, so nothing larger exists.
            q55 because most of the photo sits under the blur and tint; 768w is what phones pick (412px at 1.75x).
            Regenerate: cwebp -q 55 -m 6 -resize <w> 0 public/hero-hills.jpg -o public/hero/hills-<w>.webp */}
        {/* eslint-disable-next-line @next/next/no-img-element -- static files, see above */}
        <img
          src="/hero/hills-1279.webp"
          srcSet="/hero/hills-640.webp 640w, /hero/hills-768.webp 768w, /hero/hills-960.webp 960w, /hero/hills-1279.webp 1279w"
          sizes="100vw"
          width={1279}
          height={720}
          alt="Rolling hills and wildflowers under a blue sky, the PostRally hero background"
          fetchPriority="high"
          className="hero-photo absolute inset-0 size-full object-cover object-bottom"
        />
        {/* Clear blue in the photo's own sky colour behind the text only; the clouds frame it. */}
        {/* Depth of field: the photo goes soft behind the text (distribution.studio style), sharp at the
            sides and over the hills. A faint tint in the photo's own sky blue sits on top if needed. */}
        <div aria-hidden className="hero-focus absolute inset-0" />
        <div aria-hidden className="hero-clearing absolute inset-0" />
        <div aria-hidden className="hero-top-fade absolute inset-x-0 top-0 h-28" />
        <SkyLife />

        <div className={`${gutter} relative pt-24 pb-52 text-center sm:pt-24 sm:pb-48`}>
          <h1 id="hero-title" className="text-white">
            {/* The slogan has no search words; this names the product and category for search and screen readers. */}
            <span className="sr-only">{hero.srLead}</span>
            {hero.lines.map((line, i) => (
              <Fragment key={line}>
                {/* A space between the block lines, or the page text reads "platform.All". */}
                {i > 0 && " "}
                <span
                className={
                  i === 0
                    ? "block font-sans text-[clamp(1.8rem,1rem+3.6vw,4rem)] leading-[1.02] font-bold tracking-[-0.04em]"
                    : "block font-heading text-[clamp(2.3rem,1.2rem+4.8vw,5rem)] leading-[1] italic"
                }
              >
                {line.split(" ").map((w, j) => (
                  <Fragment key={w}>
                    {j > 0 && " "}
                    <span className="word-in inline-block" style={{ animationDelay: `${TIMING.firstWord + word++ * TIMING.wordStagger}ms` }}>
                      {w}
                    </span>
                  </Fragment>
                ))}
                </span>
              </Fragment>
            ))}
          </h1>
          {/* 24px from sm up counts as large text for WCAG (3:1), so the sky behind it needs less blue. */}
          <p className="hero-rise mx-auto mt-5 max-w-4xl text-xl leading-snug font-medium text-balance text-white sm:text-2xl" style={{ animationDelay: `${TIMING.body}ms` }}>
            {hero.category} {hero.body}
          </p>
          <div className="hero-in mt-7 flex flex-wrap items-center justify-center gap-3" style={{ animationDelay: `${TIMING.cta}ms` }}>
            {/* The one solid action: sign-up is live. "See what it does" stays as the second, lighter choice. */}
            <Link
              href="/signup"
              className="inline-flex min-h-13 items-center rounded-full bg-ink px-7 text-base font-semibold text-white shadow-[0_12px_32px_rgb(4_40_90/0.35)] transition-transform duration-200 ease-out hover:-translate-y-0.5"
            >
              {signupLabel}
            </Link>
            <a
              href={hero.primary.href}
              className="group inline-flex min-h-13 items-center gap-3 rounded-full bg-linear-to-b from-white to-[#eef4fb] py-1.5 pr-7 pl-1.5 text-base font-semibold text-ink shadow-[inset_0_1px_0_#fff,0_0_0_1px_rgb(255_255_255/0.6),0_12px_32px_rgb(4_40_90/0.35)] transition-transform duration-200 ease-out hover:-translate-y-0.5"
            >
              <span aria-hidden className="grid size-10 place-items-center rounded-full bg-[#0a6fb6] shadow-[inset_0_1px_0_rgb(255_255_255/0.35)] transition-transform duration-200 ease-out group-hover:scale-105">
                <svg viewBox="0 0 16 16" className="size-4 fill-none stroke-white" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M8 3v10m0 0 4-4m-4 4L4 9" />
                </svg>
              </span>
              {hero.primary.label}
            </a>
          </div>
          <NetworkRow />
        </div>
      </div>

      <div className={`${gutter} hero-in relative z-10 -mt-48 sm:-mt-44`} style={{ animationDelay: `${TIMING.screen}ms` }}>
        <ComposerDemoSlot />
      </div>
    </section>
  );
}
