import { about, faq, footer, hero, demo, legalUpdated, platforms, productName, siteUpdated } from "@/landing/content";
import { channelFaqs, channels, compareFaqs, comparedOn, comparisons, hubs, integrationFaqs, integrations, related, seoPagesUpdated, type Faq, type Hub, type SeoPage } from "@/landing/seo-pages";
import { guides, guidesHub, guidesUpdated, type Guide } from "@/landing/guides";
import { siteUrl } from "@/lib/site";
import { isoDay } from "@/lib/seo";
import { formatPrice, plans, priceFor, pricingFaqs, pricingUpdated, trialDays } from "@/landing/pricing";

// Single source for every public page as markdown. /<path>.md, `Accept: text/markdown`, /llms.txt,
// /llms-full.txt and sitemap.xml all read this list, so a page cannot exist in one and not the others.
// Adding a public route = add it here (sitemap and llms files follow); ai-pages.check.ts fails until you do.

// lastModified is required and must be the date the page's content last changed (legal updates, guide
// checks, siteUpdated/seoPagesUpdated/pricingUpdated). A fake "now" on every build teaches search engines
// to ignore it, and a missing one leaves a <url> without <lastmod>.
// `md` is the page body. renderMd() adds the shared header (title, summary, canonical, date) and Related.
export type AiPage = {
  path: string;
  title: string;
  description: string;
  priority: number;
  section: string;
  md: string;
  lastModified: string;
  related?: { href: string; label: string }[];
};

const list = (items: readonly string[]) => items.map((i) => `- ${i}`).join("\n");
const steps = (items: readonly string[]) => items.map((s, i) => `${i + 1}. ${s}`).join("\n");

const faqMd = (items: Faq[]) => ["", "## FAQ", ...items.flatMap((i) => ["", `### ${i.q}`, i.a])];

const seoMd = (p: SeoPage, faqs: Faq[]) =>
  ["## What you can do", list(p.points), ...(p.steps ? ["", "## How to connect", steps(p.steps)] : []), ...faqMd(faqs)].join("\n");

const compareMd = (p: (typeof comparisons)[number]) =>
  [
    `| | ${productName} | ${p.name} |`, "| --- | --- | --- |",
    ...p.rows.map((r) => `| ${r.label} | ${r.postrally} | ${r.them} |`),
    "", `## Why people pick ${productName} over ${p.name}`, list(p.postrallyIsDifferent),
    "", `## When ${p.name} still fits`, list(p.theyAreStronger),
    "", "## Bottom line", p.bottomLine,
    "", `## Sources, checked ${comparedOn}`, ...p.sources.map((s) => `- [${s.label}](${s.url})`),
    ...faqMd(compareFaqs(p)),
  ].join("\n");

const guideMd = (g: Guide) =>
  ["## Steps", steps(g.steps), "", "## Good to know", list(g.notes), ...faqMd(g.faqs)].join("\n");

const planMd = (plan: (typeof plans)[number]) => {
  const intl = `${formatPrice(priceFor(plan, "intl", "month"), "intl")}/month`;
  const india = `${formatPrice(priceFor(plan, "india", "month"), "india")}/month in India`;
  const price = plan.monthly.intl === 0 ? "$0" : `${intl} (${india})`;
  return [`### ${plan.name}: ${price}`, plan.forWho, list(plan.features)].join("\n");
};

const pricingMd = [
  `Every paid plan starts with a ${trialDays}-day free trial. Cancel anytime, no questions asked.`,
  "Yearly billing costs 10 months: two months free. Prices are per workspace, not per person.",
  "",
  "## Plans",
  ...plans.flatMap((p) => ["", planMd(p)]),
  "",
  "## FAQ",
  ...pricingFaqs.flatMap((i) => ["", `### ${i.q}`, i.a]),
].join("\n");

const hubMd = (hub: Hub) => hub.links.map((l) => `- [${l.label}](${siteUrl}${l.href}): ${l.description}`).join("\n");

const hubPage = (hub: Hub, section: string, lastModified: string): AiPage => ({
  path: hub.path, title: hub.title, description: hub.description, priority: 0.6, section, md: hubMd(hub), lastModified,
});

const aboutMd = [
  ...about.sections.flatMap((s) => [`## ${s.heading}`, ...s.paragraphs.flatMap((p) => ["", p]), ""]),
  `## ${about.confirmation.heading}`, "", steps(about.confirmation.steps),
  "", "## Pricing", "", `${about.pricing} See [pricing](${siteUrl}/pricing).`,
].join("\n");

const legal = (path: string, title: string, description: string): AiPage => ({
  path, title, description, priority: 0.3, section: "Legal", lastModified: legalUpdated,
  md: `Full text: ${siteUrl}${path}`,
});

/** Related links the HTML page shows, as absolute HTML URLs (not .md). */
const relatedSeo = (pages: readonly SeoPage[], base: string, slug: string) =>
  related(pages, slug).map((p) => ({ href: `${base}/${p.slug}`, label: p.title }));

export const aiPages: AiPage[] = [
  {
    path: "/", title: productName, description: footer.description, priority: 1, section: "Product", lastModified: siteUpdated,
    md: [
      hero.body, "",
      `## What is ${productName}?`, demo.body, "", "## Networks", list(platforms), "",
      "## FAQ", ...faq.items.flatMap((i) => [`### ${i.q}`, i.a, ""]),
    ].join("\n"),
  },
  ...integrations.map((p) => ({
    path: `/integrations/${p.slug}`, title: p.title, description: p.description, priority: 0.8, section: "Use it from",
    md: seoMd(p, integrationFaqs(p)), lastModified: seoPagesUpdated, related: relatedSeo(integrations, "/integrations", p.slug),
  })),
  ...channels.map((p) => ({
    path: `/channels/${p.slug}`, title: p.title, description: p.description, priority: 0.7, section: "Networks",
    md: seoMd(p, channelFaqs(p)), lastModified: seoPagesUpdated, related: relatedSeo(channels, "/channels", p.slug),
  })),
  ...comparisons.map((p) => ({ path: `/vs/${p.slug}`, title: p.title, description: p.description, priority: 0.7, section: "Compare", md: compareMd(p), lastModified: seoPagesUpdated })),
  ...guides.map((g) => ({
    path: `/guides/${g.slug}`, title: g.title, description: g.description, priority: 0.7, section: "Guides",
    md: guideMd(g), lastModified: guidesUpdated, related: g.related,
  })),
  hubPage(hubs.integrations, "Use it from", seoPagesUpdated),
  hubPage(hubs.channels, "Networks", seoPagesUpdated),
  hubPage(hubs.vs, "Compare", seoPagesUpdated),
  hubPage(guidesHub, "Guides", guidesUpdated),
  {
    path: "/pricing",
    title: `${productName} pricing`,
    description: `Free plan, then Starter, Pro and Agency. ${trialDays}-day free trial, cancel anytime.`,
    priority: 0.9,
    section: "Product",
    md: pricingMd,
    lastModified: pricingUpdated,
  },
  { path: about.path, title: about.title, description: about.description, priority: 0.5, section: "Product", md: aboutMd, lastModified: siteUpdated },
  legal("/privacy", "Privacy Policy", `What ${productName} collects, why, who processes it and how to delete it.`),
  legal("/terms", "Terms of Service", `The terms for using ${productName}.`),
  legal("/refunds", "Refund and Cancellation Policy", `How the trial, cancelling and refunds work on ${productName}.`),
];

export const findAiPage = (path: string) => aiPages.find((p) => p.path === path);

/** Canonical HTML URL of a page (the markdown is a noindex alternate of it). */
export const htmlUrl = (path: string) => (path === "/" ? siteUrl : `${siteUrl}${path}`);

/** The full markdown document for a page: shared header, the page body, then Related. */
export function renderMd(p: AiPage): string {
  const header = [`# ${p.title}`, "", `> ${p.description}`, "", `Canonical: ${htmlUrl(p.path)}`];
  header.push(`Last updated: ${isoDay(p.lastModified)}`);
  const relatedLinks = p.related?.map((l) => `- [${l.label}](${siteUrl}${l.href})`) ?? [];
  const relatedBlock = relatedLinks.length ? ["", "## Related", ...relatedLinks] : [];
  return [...header, "", p.md, ...relatedBlock].join("\n");
}

/** `<link rel="alternate" type="text/markdown">` for a page's metadata.alternates.types. */
export const mdAlt = (path: string) => ({ "text/markdown": `${path === "/" ? "/index" : path}.md` });
