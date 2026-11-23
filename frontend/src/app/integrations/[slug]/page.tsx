import type { Metadata } from "next";
import { mdAlt } from "@/lib/ai-pages";
import { shareTags } from "@/lib/seo";
import { notFound } from "next/navigation";
import { integrations } from "@/landing/seo-pages";
import { SeoPageView } from "@/landing/seo-page";

// Static: one page per entry in seo-pages.ts; any other slug is a 404 (notFound below).
export function generateStaticParams() {
  return integrations.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: PageProps<"/integrations/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const page = integrations.find((p) => p.slug === slug);
  if (!page) return {};
  const title = `${page.title} | PostRally`;
  const path = `/integrations/${page.slug}`;
  return {
    title,
    description: page.description,
    alternates: { canonical: path, types: mdAlt(path) },
    ...shareTags(title, page.description, path),
  };
}

export default async function Page({ params }: PageProps<"/integrations/[slug]">) {
  const { slug } = await params;
  const page = integrations.find((p) => p.slug === slug);
  if (!page) notFound();
  return <SeoPageView page={page} kind="Integration" />;
}
