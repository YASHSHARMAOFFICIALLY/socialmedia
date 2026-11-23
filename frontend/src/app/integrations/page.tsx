import type { Metadata } from "next";
import { mdAlt } from "@/lib/ai-pages";
import { shareTags } from "@/lib/seo";
import { hubs } from "@/landing/seo-pages";
import { HubPageView } from "@/landing/hub-page";

const hub = hubs.integrations;
const title = `${hub.title} | PostRally`;

export const metadata: Metadata = {
  title,
  description: hub.description,
  alternates: { canonical: hub.path, types: mdAlt(hub.path) },
  ...shareTags(title, hub.description, hub.path),
};

export default function Page() {
  return <HubPageView title={hub.title} description={hub.description} path={hub.path} links={hub.links} />;
}
