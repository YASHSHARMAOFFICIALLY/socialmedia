import type { Metadata } from "next";
import Link from "next/link";
import "@/landing/landing.css";
import { mdAlt } from "@/lib/ai-pages";
import { shareTags } from "@/lib/seo";
import { about, productName } from "@/landing/content";
import { SiteHeader } from "@/landing/sections/site-header";
import { SiteFooter } from "@/landing/sections/site-footer";
import { gutter } from "@/landing/components/layout";
import { Breadcrumbs } from "@/landing/components/breadcrumbs";

const title = `${about.title} | ${productName}`;

export const metadata: Metadata = {
  title,
  description: about.description,
  alternates: { canonical: about.path, types: mdAlt(about.path) },
  ...shareTags(title, about.description, about.path),
};

// Same shell and text column as /privacy and /terms (legal-page.tsx), without the "last updated" line.
const article =
  "mt-4 max-w-2xl text-base leading-relaxed text-ink [&_a]:underline [&_a]:underline-offset-4 " +
  "[&_h2]:mt-12 [&_h2]:text-xl [&_h2]:font-semibold [&_li]:mt-2 [&_p]:mt-4 " +
  "[&_ol]:mt-4 [&_ol]:list-decimal [&_ol]:pl-5";

export default function Page() {
  return (
    <div className="landing relative flex-1 bg-paper font-sans text-ink">
      <SiteHeader solid />
      <main className={`${gutter} pt-36 pb-24 sm:pt-44 sm:pb-32`}>
        <Breadcrumbs
          items={[
            { name: "Home", path: "/" },
            { name: "About", path: about.path },
          ]}
        />
        <article className={article}>
          <h1 className="font-heading text-heading text-ink">{about.title}</h1>
          <p className="text-lg text-muted">{about.description}</p>
          {about.sections.map((section) => (
            <section key={section.heading}>
              <h2>{section.heading}</h2>
              {section.paragraphs.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </section>
          ))}
          <h2>{about.confirmation.heading}</h2>
          <ol>
            {about.confirmation.steps.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
          <h2>Pricing</h2>
          <p>
            {about.pricing} <Link href="/pricing">See pricing</Link>.
          </p>
        </article>
      </main>
      <SiteFooter />
    </div>
  );
}
