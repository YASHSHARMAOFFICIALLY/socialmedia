import Link from "next/link";
import "./landing.css";
import type { Guide } from "./guides";
import { guidesUpdated } from "./guides";
import { AskAiRow, PageFaq, RelatedPages } from "./components/page-extras";
import { SiteHeader } from "./sections/site-header";
import { SiteFooter } from "./sections/site-footer";
import { gutter } from "./components/layout";
import { Breadcrumbs } from "./components/breadcrumbs";

// One template for every /guides/<slug> page, built from the same pieces as the network pages:
// the steps first (what the searcher came for), then the limits, then related pages and the FAQ.
// Server-rendered, no client JS.
export function GuidePageView({ guide }: { guide: Guide }) {
  const path = `/guides/${guide.slug}`;
  return (
    <div className="landing relative flex-1 bg-paper font-sans text-ink">
      <SiteHeader solid />
      <main className={`${gutter} pt-36 pb-24 sm:pt-44 sm:pb-32`}>
        <Breadcrumbs
          items={[
            { name: "Home", path: "/" },
            { name: "Guides", path: "/guides" },
            { name: guide.name, path },
          ]}
        />
        <h1 className="mt-4 max-w-3xl font-heading text-heading text-ink">{guide.title}</h1>
        <p className="mt-6 max-w-2xl text-lg text-muted">{guide.description}</p>
        <p className="mt-4 text-sm text-muted">Checked against the product on {guidesUpdated}.</p>
        <AskAiRow path={path} title={guide.title} className="mt-8" />

        <h2 className="mt-16 text-xl font-semibold text-ink">Steps</h2>
        <ol className="mt-6 max-w-2xl list-decimal space-y-3 pl-5 text-base text-ink marker:text-muted">
          {guide.steps.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>

        <h2 className="mt-16 text-xl font-semibold text-ink">Good to know</h2>
        <ul className="mt-6 max-w-2xl divide-y divide-line border-y border-line">
          {guide.notes.map((note) => (
            <li key={note} className="py-4 text-base text-ink">
              {note}
            </li>
          ))}
        </ul>

        <Link
          href="/signup"
          className="mt-16 inline-flex min-h-12 items-center rounded-full bg-ink px-6 text-sm font-semibold text-white transition-colors hover:bg-ink/85"
        >
          Create a free account
        </Link>

        <RelatedPages links={guide.related} />
        <PageFaq items={guide.faqs} path={path} title={guide.title} />
      </main>
      <SiteFooter />
    </div>
  );
}
