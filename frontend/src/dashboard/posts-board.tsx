"use client";

import { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { CircleCheck, CircleDashed, Clock3, Eye, PenSquare, SquareKanban } from "lucide-react";
import StackedEmptyState from "@/components/kokonutui/stacked-empty-state";
import { BlurFade } from "@/components/ui/blur-fade";
import { Button } from "@/components/ui/button";
import { BrandGlyph } from "@/landing/components/brand-glyph";
import { cn } from "@/lib/utils";
import { send, useApi } from "./api";
import { useWorkspaces } from "./workspace";
import { buildBoard, columns, type CalendarData, type Card, type ColumnKey, type ReviewPost } from "./board";
import { ErrorState, LoadingRows } from "./states";
import { errorLines, useToast } from "./toast";

// Posts board: Drafts, In review, Scheduled, Published. Look and motion after Cult UI's kanban-board
// (status icon per column, springy card enter/exit, hover lift); no drag, because a post can't move
// freely between these states. Scheduled and Published cover 30 days either side of today.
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

const columnIcon: Record<ColumnKey, { icon: typeof CircleDashed; color: string }> = {
  draft: { icon: CircleDashed, color: "text-muted-foreground" },
  review: { icon: Eye, color: "text-amber-600" },
  scheduled: { icon: Clock3, color: "text-(--brand)" },
  published: { icon: CircleCheck, color: "text-[#1d7a45]" },
};

const spring = { type: "spring", stiffness: 320, damping: 28 } as const;

const cardVariants = {
  initial: { opacity: 0, y: 8, scale: 0.97, filter: "blur(4px)" },
  animate: { opacity: 1, y: 0, scale: 1, filter: "blur(0px)" },
  exit: { opacity: 0, y: -6, scale: 0.98, filter: "blur(3px)" },
};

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
  if (!calendar.data || !review.data || !base) {
    return <LoadingRows label="Loading your posts" rows={4} />;
  }

  const board = buildBoard(calendar.data, review.data);
  const refresh = () => void calendar.mutate();
  const total = Object.values(board).reduce((n, cards) => n + cards.length, 0);

  return (
    <div>
      <BlurFade className="flex flex-wrap items-center gap-3">
        <h1 className="font-heading text-4xl text-foreground">Posts</h1>
        <Button size="lg" className="ml-auto" nativeButton={false} render={<Link href="/dashboard/new" />}>
          <PenSquare aria-hidden />
          New post
        </Button>
      </BlurFade>
      {total === 0 ? (
        <StackedEmptyState
          icon={SquareKanban}
          title="No posts yet"
          description="Write one post and send it to every account you connect. It shows up here as a draft, then scheduled, then published."
          className="mt-10 rounded-2xl border border-dashed py-14"
          actions={
            <>
              <Button size="lg" nativeButton={false} render={<Link href="/dashboard/new" />}>
                Write a post
              </Button>
              <Button variant="outline" size="lg" nativeButton={false} render={<Link href="/dashboard/accounts" />}>
                Connect an account
              </Button>
            </>
          }
        />
      ) : (
        <div className="mt-6 grid gap-5 md:grid-cols-2 xl:grid-cols-4">
          {columns.map((column, i) => (
            <BlurFade key={column.key} delay={0.05 * i}>
              <Column
                column={column.key}
                label={column.label}
                empty={column.empty}
                cards={board[column.key]}
                base={base}
                onChange={refresh}
              />
            </BlurFade>
          ))}
        </div>
      )}
      {calendar.data.truncated && (
        <p className="mt-4 text-sm text-muted-foreground">Showing the first 1,000 destinations in these 60 days.</p>
      )}
    </div>
  );
}

type ColumnProps = {
  column: ColumnKey;
  label: string;
  empty: string;
  cards: Card[];
  base: string;
  onChange: () => void;
};

function Column({ column, label, empty, cards, base, onChange }: ColumnProps) {
  const id = `col-${column}`;
  const { icon: Icon, color } = columnIcon[column];
  return (
    <section aria-labelledby={id} className="flex flex-col">
      <h2 id={id} className="mb-3 flex items-center gap-2 px-0.5 text-sm font-semibold text-foreground">
        <Icon aria-hidden className={cn("size-3.5", color)} strokeWidth={2.4} />
        {label}
        <motion.span
          key={cards.length}
          initial={{ scale: 0.6, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={spring}
          className="ml-auto text-muted-foreground tabular-nums"
        >
          {cards.length}
        </motion.span>
      </h2>
      <div className="flex min-h-24 flex-col gap-2 rounded-2xl bg-muted/60 p-1.5">
        {cards.length === 0 ? (
          <p className="px-2.5 py-3 text-sm text-muted-foreground">{empty}</p>
        ) : (
          <AnimatePresence initial={false} mode="popLayout">
            {cards.map((card, i) => (
              <PostCard key={card.postId} card={card} index={i} column={column} base={base} onChange={onChange} />
            ))}
          </AnimatePresence>
        )}
      </div>
    </section>
  );
}

type PostCardProps = { card: Card; index: number; column: ColumnKey; base: string; onChange: () => void };

function PostCard({ card, index, column, base, onChange }: PostCardProps) {
  const reduce = useReducedMotion();
  const failed = card.failedJobs.length;
  return (
    <motion.article
      layout
      variants={cardVariants}
      initial="initial"
      animate="animate"
      exit="exit"
      transition={{ ...spring, delay: reduce ? 0 : index * 0.04 }}
      whileHover={reduce ? undefined : { y: -2 }}
      className="rounded-xl bg-card p-3 shadow-[0_0_0_1px_var(--border),0_1px_2px_rgb(0_0_0/0.04),0_2px_6px_rgb(0_0_0/0.03)] transition-shadow hover:shadow-[0_0_0_1px_var(--border),0_4px_12px_rgb(0_0_0/0.08)]"
    >
      <p className="line-clamp-3 text-sm font-medium text-pretty text-foreground">{card.text}</p>
      {card.networks.length > 0 && (
        <ul className="mt-2 flex flex-wrap gap-1">
          {card.networks.map((name) => (
            <li
              key={name}
              className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground"
            >
              <BrandGlyph name={name} className="size-3" />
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
      {failed > 0 && (
        <p className="mt-2 text-xs font-medium text-destructive">
          Failed on {failed} {failed === 1 ? "network" : "networks"}
        </p>
      )}
      {column === "scheduled" && card.cancellable && <CancelSchedule postId={card.postId} text={card.text} base={base} onChange={onChange} />}
      {failed > 0 && <RetryFailed jobIds={card.failedJobs} base={base} onChange={onChange} />}
    </motion.article>
  );
}

type ActionProps = { base: string; onChange: () => void };

// Two steps: cancelling stops every destination that hasn't gone out yet; the post goes back to Drafts.
function CancelSchedule({ postId, text, base, onChange }: ActionProps & { postId: string; text: string }) {
  const toast = useToast();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);

  function cancel() {
    setBusy(true);
    const task = async () => {
      try {
        await send("DELETE", `${base}/posts/${postId}/schedule`);
        onChange();
      } finally {
        setBusy(false);
        setConfirming(false);
      }
    };
    toast.show(task, {
      loading: "Cancelling the schedule",
      success: ["Schedule cancelled", `“${text.slice(0, 60)}” is back in Drafts.`],
      error: errorLines("Couldn't cancel the schedule"),
    });
  }

  return (
    <div className="mt-2 flex flex-wrap gap-2">
      {confirming ? (
        <>
          <Button variant="destructive" size="sm" disabled={busy} onClick={cancel}>
            Cancel schedule
          </Button>
          <Button variant="outline" size="sm" disabled={busy} onClick={() => setConfirming(false)}>
            Keep
          </Button>
        </>
      ) : (
        <Button variant="outline" size="sm" onClick={() => setConfirming(true)}>
          Cancel
        </Button>
      )}
    </div>
  );
}

function RetryFailed({ jobIds, base, onChange }: ActionProps & { jobIds: string[] }) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);

  function retry() {
    setBusy(true);
    const task = async (report: (done: number) => void) => {
      try {
        let done = 0;
        for (const jobId of jobIds) {
          await send("POST", `${base}/publications/${jobId}/retry`);
          done += 1;
          report(done);
        }
        onChange();
      } finally {
        setBusy(false);
      }
    };
    const networks = jobIds.length === 1 ? "network" : "networks";
    toast.show(task, {
      loading: "Retrying",
      count: { total: jobIds.length, unit: networks, verb: "queued" },
      success: ["Queued again", "It goes out in the next minute or two."],
      error: errorLines("Couldn't retry"),
    });
  }

  return (
    <div className="mt-2">
      <Button variant="outline" size="sm" disabled={busy} onClick={retry}>
        {busy ? "Retrying…" : "Retry"}
      </Button>
    </div>
  );
}
