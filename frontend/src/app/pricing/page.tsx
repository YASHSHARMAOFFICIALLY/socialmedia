import type { Metadata } from "next";
import "@/landing/landing.css";
import { mdAlt } from "@/lib/ai-pages";
import { shareTags } from "@/lib/seo";
import { SiteHeader } from "@/landing/sections/site-header";
import { SiteFooter } from "@/landing/sections/site-footer";
import { Breadcrumbs } from "@/landing/components/breadcrumbs";
import { gutter } from "@/landing/components/layout";
import { PageFaq } from "@/landing/components/page-extras";
import { PricingTable } from "@/landing/pricing-table";
import { indiaPaidPrices, plans, pricingFaqs, trialDays } from "@/landing/pricing";
import { JsonLd } from "@/components/json-ld";
import { application, organization } from "@/lib/structured-data";

const title = "PostRally pricing";
const description = `Free plan, then Starter, Pro and Agency, monthly or yearly with two months free. Every paid plan starts with a ${trialDays}-day free trial. Cancel anytime.`;

// Lowest paid USD price, from pricing.ts, so the title can't go stale.
const paidPrices = plans.map((plan) => plan.monthly.intl).filter((price) => price > 0);
const lowestPaid = Math.min(...paidPrices);
const pageTitle = `PostRally Pricing: Free Plan, Paid Plans from $${lowestPaid}/month`;
const pageDescription = description;

export const metadata: Metadata = {
  title: pageTitle,
  description: pageDescription,
  alternates: { canonical: "/pricing", types: mdAlt("/pricing") },
  ...shareTags(pageTitle, pageDescription, "/pricing"),
};

// The same application + offers as the home page, so /pricing is not FAQ-only for rich results.
const jsonLd = { "@context": "https://schema.org", "@graph": [organization, application] };

export default function Page() {
  return (
    <div className="landing relative flex-1 bg-white font-sans text-ink">
      <JsonLd data={jsonLd} />
      <SiteHeader solid />
      <main className={`${gutter} pt-36 pb-24 sm:pt-44 sm:pb-32`}>
        <Breadcrumbs
          items={[
            { name: "Home", path: "/" },
            { name: "Pricing", path: "/pricing" },
          ]}
        />
        <h1 className="mt-4 max-w-3xl font-heading text-heading text-ink">
          Start free. Try any paid plan for {trialDays} days.
        </h1>
        <p className="mt-6 max-w-2xl text-lg text-muted">{description}</p>
        {/* Static text, not behind the currency toggle: crawlers and AI answers need the rupee prices. */}
        <p className="mt-3 max-w-2xl text-lg text-ink">In India: {indiaPaidPrices()}.</p>

        <div className="mt-12">
          <h2 className="sr-only">Plans</h2>
          <PricingTable />
        </div>

        <PageFaq items={pricingFaqs} path="/pricing" title={title} />
      </main>
      <SiteFooter />
    </div>
  );
}
