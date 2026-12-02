import Link from "next/link";
import { askAi, footer, nav, productName } from "../content";
import { channels, comparisons, integrations } from "../seo-pages";
import { guides } from "../guides";
import { gutter } from "../components/layout";
import { LogoMark } from "./site-header";
import { BrandGlyph as Glyph } from "../components/brand-glyph";

// Link-heavy SEO footer (Postiz/Ribbon, light, brand glyph beside each link; docs/landing-reference.md §3).
// Three bands: brand and "Ask AI about PostRally" across the top, five even link columns, then a
// large quiet wordmark that closes the page. Every link opens a real page or section: the AI and network columns go to one
// static page each (seo-pages.ts), which is what makes the footer an internal-link hub.
const linkClass =
  "inline-flex min-h-9 items-center gap-2.5 text-sm text-muted transition-colors hover:text-ink";

function Column({
  title,
  children,
  list,
  id,
  href,
}: {
  title: string;
  children: React.ReactNode;
  list?: string;
  id?: string;
  /** Hub page listing everything in this column. */
  href?: string;
}) {
  return (
    <nav id={id} aria-label={title} className="scroll-mt-28">
      {/* <p>, not <h2>: footer labels are not content sections, so they stay out of the heading outline. */}
      <p className="text-sm font-semibold text-ink">
        {href ? (
          <Link href={href} className="underline-offset-4 hover:underline">
            {title}
          </Link>
        ) : (
          title
        )}
      </p>
      <ul className={`mt-4 ${list ?? ""}`}>{children}</ul>
    </nav>
  );
}

export function SiteFooter() {
  const year = 2026; // ponytail: fixed; static pages would freeze `new Date()` at build time anyway
  return (
    <footer className="border-t border-line bg-white">
      {/* Top band: who we are, and the one-click way to ask an AI about us. */}
      <div
        className={`${gutter} flex flex-col gap-8 py-14 lg:flex-row lg:items-end lg:justify-between`}
      >
        <div className="max-w-md">
          <Link
            href="/"
            className="inline-flex min-h-11 items-center gap-2.5 font-heading text-2xl text-ink"
          >
            <LogoMark />
            {productName}
          </Link>
          <p className="mt-3 text-base leading-relaxed text-muted">
            {footer.description}
          </p>
        </div>
        <div>
          <p className="text-sm font-semibold text-ink">{askAi.title}</p>
          <ul className="mt-3 flex flex-wrap gap-2">
            {askAi.links.map((l) => (
              <li key={l.name}>
                <a
                  href={l.url + encodeURIComponent(askAi.prompt)}
                  target="_blank"
                  rel="nofollow noopener noreferrer"
                  className="inline-flex min-h-10 items-center gap-2 rounded-full border border-line px-3.5 text-sm font-medium text-ink transition-colors hover:border-ink"
                >
                  <Glyph name={l.name} />
                  {l.name}
                  <span className="sr-only"> (opens in a new tab)</span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="border-t border-line">
        <div
          className={`${gutter} grid grid-cols-2 gap-x-8 gap-y-12 py-14 md:grid-cols-3 lg:grid-cols-[1fr_1fr_1.6fr_1fr_1fr]`}
        >
          <Column title={productName}>
            {nav.map((item) => (
              <li key={item.href}>
                <a href={item.href} className={linkClass}>
                  {item.label}
                </a>
              </li>
            ))}
            <li>
              <Link href="/#more" className={linkClass}>
                All features
              </Link>
            </li>
            <li>
              <Link href="/about" className={linkClass}>
                About
              </Link>
            </li>
            <li>
              <Link href="/login" className={linkClass}>
                Log in
              </Link>
            </li>
            <li>
              <Link href="/signup" className={linkClass}>
                Sign up
              </Link>
            </li>
          </Column>

          <Column title="Use it from" id="integrations" href="/integrations">
            {integrations.map((p) => (
              <li key={p.slug}>
                {/* Opens the product's own site; the REST API has none, so it opens our page. */}
                {p.site ? (
                  <a href={p.site} target="_blank" rel="noopener noreferrer" className={linkClass}>
                    <Glyph name={p.name === "Claude Code" ? "Claude" : p.name} />
                    {p.name}
                    <span className="sr-only"> (opens in a new tab)</span>
                  </a>
                ) : (
                  <Link href={`/integrations/${p.slug}`} className={linkClass}>
                    <Glyph name={p.name} />
                    {p.name}
                  </Link>
                )}
              </li>
            ))}
          </Column>

          <Column title="Networks" list="grid grid-cols-2 gap-x-6" href="/channels">
            {channels.map((p) => (
              <li key={p.slug}>
                <Link href={`/channels/${p.slug}`} className={linkClass}>
                  <Glyph name={p.name} />
                  {p.name}
                </Link>
              </li>
            ))}
          </Column>

          <Column title="Compare" id="compare" href="/vs">
            {comparisons.map((p) => (
              <li key={p.slug}>
                <Link href={`/vs/${p.slug}`} className={linkClass}>
                  vs {p.name}
                </Link>
              </li>
            ))}
          </Column>

          {/* Ribbon's GUIDES column: every guide page by its search title. "Use it from" opens the
              products' own sites, so this is where those pages get their internal links. */}
          <Column title="Guides" id="guides" href="/guides">
            {guides.map((g) => (
              <li key={g.slug}>
                <Link href={`/guides/${g.slug}`} className={linkClass}>
                  {g.name}
                </Link>
              </li>
            ))}
            {integrations.map((p) => (
              <li key={p.slug}>
                <Link href={`/integrations/${p.slug}`} className={linkClass}>
                  {p.title.replace("Schedule social media posts from", "Post from")}
                </Link>
              </li>
            ))}
          </Column>
        </div>
      </div>
      <div className="border-t border-line">
        <div
          className={`${gutter} flex flex-col gap-2 py-6 text-xs text-muted sm:flex-row sm:justify-between`}
        >
          <p>
            © {year} {productName}. Start free, or{" "}
            <Link
              href="/pricing"
              className="font-medium text-ink underline decoration-line underline-offset-4 hover:decoration-ink"
            >
              try any paid plan for 7 days
            </Link>
            .
          </p>
          <p className="flex flex-wrap items-center gap-x-4">
            <span>
              Supports {channels.length} networks from one composer, your AI
              assistant or the API.
            </span>
            <Link href="/privacy" className="inline-flex min-h-9 items-center hover:text-ink">
              Privacy
            </Link>
            <Link href="/terms" className="inline-flex min-h-9 items-center hover:text-ink">
              Terms
            </Link>
            <Link href="/refunds" className="inline-flex min-h-9 items-center hover:text-ink">
              Refunds
            </Link>
            {/* react-doctor-disable-next-line react-doctor/nextjs-no-a-element -- a text file, not a page: next/link would try a client-side page load first */}
            <a href="/llms.txt" className="inline-flex min-h-9 items-center hover:text-ink">
              llms.txt
            </a>
            {/* react-doctor-disable-next-line react-doctor/nextjs-no-a-element -- a text file, not a page: next/link would try a client-side page load first */}
            <a href="/sitemap.xml" className="inline-flex min-h-9 items-center hover:text-ink">
              Sitemap
            </a>
          </p>
        </div>
      </div>
      {/* The name, large and quiet, as the page's last line. Decorative: the logo link above names it. */}
      <div aria-hidden className={`${gutter} overflow-hidden`}>
        <p data-text={productName} className="translate-y-[18%] text-center font-heading text-[clamp(5rem,22vw,19rem)] leading-[0.8] tracking-tight text-ink/[0.07] select-none before:content-[attr(data-text)]" />
      </div>
    </footer>
  );
}
