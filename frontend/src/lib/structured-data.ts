import { footer, productName } from "@/landing/content";
import { formatPrice, plans } from "@/landing/pricing";
import { siteUrl } from "@/lib/site";

// Organization + SoftwareApplication + WebSite for search and AI engines. The home page carries all three;
// /pricing repeats the application with its offers. Offers come from pricing.ts so they can't drift from
// /pricing. No aggregateRating until real reviews exist.

// USD is the schema price; the India price rides in the description (one Offer per plan keeps it simple
// for Rich Results, and checkout picks the currency from the billing country anyway).
function offerDescription(plan: (typeof plans)[number]): string {
  if (plan.monthly.india === 0) {
    return "Free plan, per workspace.";
  }
  const india = formatPrice(plan.monthly.india, "india").replace("₹", "INR ");
  return `Per workspace per month. India: ${india}.`;
}

const offers = plans.map((plan) => ({
  "@type": "Offer",
  name: plan.name,
  price: String(plan.monthly.intl),
  priceCurrency: "USD",
  description: offerDescription(plan),
  url: `${siteUrl}/pricing`,
}));

export const organization = {
  "@type": "Organization",
  "@id": `${siteUrl}/#org`,
  name: productName,
  alternateName: "Post Rally",
  url: siteUrl,
  logo: `${siteUrl}/logo-512.png`,
  description: footer.description,
  // Separates us from the unrelated "Postrally" treasure-hunt app and the Rauschenberg print.
  disambiguatingDescription: "A social media scheduling and publishing tool, not a treasure-hunt app.",
  founder: { "@type": "Person", name: "Yash Sharma", url: "https://buildwithyash.com" },
  // No sameAs until an official PostRally profile exists (TODO.local.md). A personal account is not the organisation.
};

export const application = {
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

export const website = {
  "@type": "WebSite",
  "@id": `${siteUrl}/#site`,
  name: productName,
  url: siteUrl,
  inLanguage: "en",
  publisher: { "@id": `${siteUrl}/#org` },
};
