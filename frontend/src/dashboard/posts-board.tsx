"use client";

import { useState } from "react";
import Link from "next/link";
import { BrandGlyph } from "@/landing/components/brand-glyph";
import { useApi } from "./api";
import { useWorkspaces } from "./workspace";
import { buildBoard, columns, type CalendarData, type Card, type ReviewPost } from "./board";
import { EmptyState, ErrorState, LoadingRows } from "./states";

// Posts board: Drafts, In review, Scheduled, Published (Studio Admin's kanban, read-only for now).
// Scheduled and Published cover 30 days either side of today, the most one calendar request returns.
const WINDOW_DAYS = 30;
const DAY_MS = 24 * 60 * 60 * 1000;

function calendarRange() {
  const now = Date.now();
  const from = new Date(now - WINDOW_DAYS * DAY_MS).toISOString();
  const to = new Date(now + WINDOW_DAYS * DAY_MS).toISOString();
  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  return new URLSearchParams({ from, to, timezone }).toString();
}

const whenFormat = new Intl.DateTimeFormat(undefined, {
  weekday: "short",
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
});

export function PostsBoard() {
  const { current } = useWorkspaces();
  // Fixed for this visit, so the SWR key (and the request) doesn't change every render.
  const [range] = useState(calendarRange);
  const base = current ? `/workspaces/${current.id}` : null;
  const calendar = useApi<CalendarData>(base && `${base}/calendar?${range}`);
  const review = useApi<ReviewPost[]>(base && `${base}/approval-requests?status=pending&limit=50`);

  const error = calendar.error ?? review.error;
  if (error) {
    const retry = () => {
      void calendar.mutate();
      void review.mutate();
    };
    return <ErrorState what="your posts" error={error} retry={retry} />;
  }
  if (!calendar.data || !review.data) {
    return <LoadingRows label="Loading your posts" rows={4} />;
  }

  const board = buildBoard(calendar.data, review.data);
  const total = Object.values(board).reduce((n, cards) => n + cards.length, 0);

  return (
    <div>
      <h1 className="font-heading text-4xl text-foreground">Posts</h1>
      {total === 0 ? (
        <div className="mt-6">
          <EmptyState title="No posts yet">
            <p>
              <Link href="/dashboard/accounts" className="font-medium text-foreground underline">
                Connect an account
              </Link>
              , then write and schedule posts from{" "}
              <Link href="/integrations" className="font-medium text-foreground underline">
                Claude, ChatGPT, Cursor or the CLI
              </Link>
              . They show up here as drafts, scheduled and published.
            </p>
          </EmptyState>
        </div>
      ) : (
        <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {columns.map((column) => (
            <Column key={column.key} label={column.label} empty={column.empty} cards={board[column.key]} />
          ))}
        </div>
      )}
      {calendar.data.truncated && (
        <p className="mt-4 text-sm text-muted-foreground">
          Showing the first 1,000 destinations in these 60 days.
        </p>
      )}
    </div>
  );
}

function Column({ label, empty, cards }: { label: string; empty: string; cards: Card[] }) {
  const id = `col-${label.replace(/\s+/g, "-").toLowerCase()}`;
  return (
    <section aria-labelledby={id} className="rounded-xl bg-muted p-2">
      <h2 id={id} className="flex items-baseline justify-between px-2 py-1.5 text-sm font-semibold text-foreground">
        {label}
        <span className="text-muted-foreground tabular-nums">{cards.length}</span>
      </h2>
      {cards.length === 0 ? (
        <p className="px-2 pt-1 pb-3 text-sm text-muted-foreground">{empty}</p>
      ) : (
        <ul className="space-y-2">
          {cards.map((card) => (
            <li key={card.postId}>
              <PostCard card={card} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function PostCard({ card }: { card: Card }) {
  return (
    <article className="rounded-lg border bg-card p-3">
      <p className="line-clamp-3 text-sm text-foreground">{card.text}</p>
      {card.networks.length > 0 && (
        <ul className="mt-2 flex flex-wrap gap-x-3 gap-y-1">
          {card.networks.map((name) => (
            <li key={name} className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
              <BrandGlyph name={name} className="size-3.5" />
              {name}
            </li>
          ))}
        </ul>
      )}
      {card.at && (
        <p className="mt-2 text-xs text-muted-foreground tabular-nums">
          <time dateTime={card.at}>{whenFormat.format(new Date(card.at))}</time>
        </p>
      )}
      {card.failed > 0 && (
        <p className="mt-2 text-xs font-medium text-destructive">
          Failed on {card.failed} {card.failed === 1 ? "network" : "networks"}
        </p>
      )}
    </article>
  );
}
