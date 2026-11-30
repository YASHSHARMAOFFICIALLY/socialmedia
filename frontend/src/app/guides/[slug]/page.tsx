import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { mdAlt } from "@/lib/ai-pages";
import { shareTags } from "@/lib/seo";
import { guides } from "@/landing/guides";
import { GuidePageView } from "@/landing/guide-page";

// Static: one page per entry in guides.ts; any other slug is a 404 (notFound below).
export function generateStaticParams() {
  return guides.map((g) => ({ slug: g.slug }));
}

export async function generateMetadata({ params }: PageProps<"/guides/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const guide = guides.find((g) => g.slug === slug);
  if (!guide) return {};
  const title = `${guide.title} | PostRally`;
  const path = `/guides/${guide.slug}`;
  return {
    title,
    description: guide.description,
    alternates: { canonical: path, types: mdAlt(path) },
    ...shareTags(title, guide.description, path),
  };
}

export default async function Page({ params }: PageProps<"/guides/[slug]">) {
  const { slug } = await params;
  const guide = guides.find((g) => g.slug === slug);
  if (!guide) notFound();
  return <GuidePageView guide={guide} />;
}
