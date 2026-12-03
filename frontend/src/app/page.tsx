import type { Metadata } from "next";
import { LandingPage } from "@/landing/landing-page";
import { mdAlt } from "@/lib/ai-pages";
import { JsonLd } from "@/components/json-ld";
import { application, organization, website } from "@/lib/structured-data";

export const metadata: Metadata = { alternates: { canonical: "/", types: mdAlt("/") } };

const jsonLd = { "@context": "https://schema.org", "@graph": [organization, application, website] };

export default function Home() {
  return (
    <>
      <JsonLd data={jsonLd} />
      <LandingPage />
    </>
  );
}
