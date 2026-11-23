import type { Metadata } from "next";
import { LandingPage } from "@/landing/landing-page";
import { footer, productName } from "@/landing/content";
import { mdAlt } from "@/lib/ai-pages";
import { siteUrl } from "@/lib/site";
import { JsonLd } from "@/components/json-ld";
import { plans } from "@/landing/pricing";

export const metadata: Metadata = { alternates: { canonical: "/", types: mdAlt("/") } };

// Organization + SoftwareApplication + WebSite structured data for search and AI engines.
// Offers come from pricing.ts so they can't drift from /pricing. No aggregateRating until real reviews exist.
const offers = plans.map((plan) => ({
  "@type": "Offer",
  name: plan.name,
  price: String(plan.monthly.intl),
  priceCurrency: "USD",
  url: `${siteUrl}/pricing`,
}));

const organization = {
  "@type": "Organization",
  "@id": `${siteUrl}/#org`,
  name: productName,
  alternateName: "Post Rally",
  url: siteUrl,
  logo: `${siteUrl}/logo-512.png`,
  description: footer.description,
  // Separates us from the unrelated "Postrally" treasure-hunt app and the Rauschenberg print.
  disambiguatingDescription: "A social media scheduling and publishing tool, not a treasure-hunt app.",
  // ponytail: add more sameAs (LinkedIn, Product Hunt) once those profiles exist, see TODO.local.md.
  sameAs: ["https://x.com/buildwithyash"],
};

const application = {
  "@type": "SoftwareApplication",
  "@id": `${siteUrl}/#app`,
  name: productName,
  alternateName: "Post Rally",
  applicationCategory: "BusinessApplication",
  applicationSubCategory: "Social media scheduler",
  operatingSystem: "Web",
  url: siteUrl,
  description: footer.description,
  featureList: [
    "Tailor one post for each of 11 networks",
    "Schedule in any timezone",
    "Analytics that only add up comparable numbers",
    "Team approvals",
    "Remote MCP server for Claude, ChatGPT and Cursor, plus a CLI and REST API",
    "AI assistants cannot publish without a confirmation code",
  ],
  offers,
  publisher: { "@id": `${siteUrl}/#org` },
};

const website = {
  "@type": "WebSite",
  "@id": `${siteUrl}/#site`,
  name: productName,
  url: siteUrl,
  inLanguage: "en",
  publisher: { "@id": `${siteUrl}/#org` },
};

const jsonLd = { "@context": "https://schema.org", "@graph": [organization, application, website] };

export default function Home() {
  return (
    <>
      <JsonLd data={jsonLd} />
      <LandingPage />
    </>
  );
}
