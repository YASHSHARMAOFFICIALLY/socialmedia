import Link from "next/link";
import "./landing.css";
import { SiteHeader } from "./sections/site-header";
import { SiteFooter } from "./sections/site-footer";
import { gutter } from "./components/layout";
import { Breadcrumbs } from "./components/breadcrumbs";
import { JsonLd } from "@/components/json-ld";
import { siteUrl } from "@/lib/site";

export type HubLink = { href: string; label: string; description: string };

// /vs, /channels, /integrations: one list page per footer column, so every detail page is two clicks
// from home and search engines get a page that links them all.
export function HubPageView({
  title,
  description,
  path,
  links,
}: {
  title: string;
  description: string;
  path: string;
  links: HubLink[];
}) {
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: title,
    description,
    url: `${siteUrl}${path}`,
    mainEntity: {
      "@type": "ItemList",
      itemListElement: links.map((link, index) => ({
        "@type": "ListItem",
        position: index + 1,
        name: link.label,
        url: `${siteUrl}${link.href}`,
      })),
    },
  };
  return (
    <div className="landing relative flex-1 bg-paper font-sans text-ink">
      <SiteHeader solid />
      <main className={`${gutter} pt-36 pb-24 sm:pt-44 sm:pb-32`}>
        <Breadcrumbs
          items={[
            { name: "Home", path: "/" },
            { name: title, path },
          ]}
        />
        <h1 className="mt-4 max-w-3xl font-heading text-heading text-ink">{title}</h1>
        <p className="mt-6 max-w-2xl text-lg text-muted">{description}</p>
        <ul className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {links.map((link) => (
            <li key={link.href}>
              <Link
                href={link.href}
                className="flex h-full flex-col rounded-2xl border border-line p-6 transition-colors hover:border-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
              >
                <span className="text-lg font-semibold text-ink">{link.label}</span>
                <span className="mt-2 text-base text-muted">{link.description}</span>
              </Link>
            </li>
          ))}
        </ul>
        <JsonLd data={structuredData} />
      </main>
      <SiteFooter />
    </div>
  );
}
