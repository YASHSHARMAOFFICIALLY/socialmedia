import type { Metadata } from "next";
import { PostsBoard } from "@/dashboard/posts-board";

// Renders after the client-side session check in the layout; see app/dashboard/layout.tsx.
export const instant = false;

export const metadata: Metadata = { title: "Posts | PostRally" };

export default function Page() {
  return <PostsBoard />;
}
