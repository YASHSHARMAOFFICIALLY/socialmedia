import { platforms } from "@/landing/content";

// Turns the API's calendar events (one per destination) and posts waiting for review into the four
// board columns, one card per post. Pure, so board.check.ts can test it without a browser.

export type JobStatus = "pending" | "scheduled" | "processing" | "published" | "failed" | "cancelled";

export type CalendarEvent = {
  id: string;
  postId: string;
  accountName: string;
  platform: string;
  status: JobStatus;
  at: string;
  /** Wall-clock time in the requested zone, "YYYY-MM-DDTHH:mm:ss". */
  localAt?: string;
  title: string | null;
  preview: string | null;
};

export type CalendarData = {
  events: CalendarEvent[];
  truncated: boolean;
  unscheduledDrafts: { postId: string; title: string | null; preview: string | null; createdAt: string }[];
};

/** A pending approval request (GET /approval-requests?status=pending): the post waits for a teammate. */
export type ReviewPost = { id: string; post_id: string; title: string | null; preview: string | null; created_at: string };

export type ColumnKey = "draft" | "review" | "scheduled" | "published";

export type Card = {
  postId: string;
  text: string;
  /** Networks this post goes to, by display name ("X", "LinkedIn"). Empty for drafts. */
  networks: string[];
  /** When it goes out or went out (earliest destination), ISO. Null for drafts and review. */
  at: string | null;
  /** Job ids of destinations that failed; shown on the card (a failure is never silent) and retried by id. */
  failedJobs: string[];
  /** Some destination is still waiting for its time (status "scheduled"), so the schedule can be cancelled.
   *  "pending" means it is already due and being sent: too late to cancel. */
  cancellable: boolean;
};

export const columns: { key: ColumnKey; label: string; empty: string }[] = [
  { key: "draft", label: "Drafts", empty: "No drafts. Posts you start and don't schedule land here." },
  { key: "review", label: "In review", empty: "Nothing waiting for approval." },
  { key: "scheduled", label: "Scheduled", empty: "Nothing scheduled in the next 30 days." },
  { key: "published", label: "Published", empty: "Nothing published in the last 30 days." },
];

/** "x" -> "X", "linkedin" -> "LinkedIn", from the landing's network list so names match everywhere. */
export function platformName(key: string): string {
  const match = platforms.find((name) => name.toLowerCase() === key.toLowerCase());
  return match ?? key;
}

function cardText(title: string | null, body: string | null): string {
  const text = title?.trim() || body?.trim();
  return text || "Untitled post";
}

function columnFor(status: JobStatus): ColumnKey | null {
  if (status === "published" || status === "failed") {
    return "published";
  }
  if (status === "cancelled") {
    return null;
  }
  return "scheduled";
}

function addEvent(cards: Map<string, Card>, event: CalendarEvent) {
  const key = `${columnFor(event.status)}:${event.postId}`;
  const network = platformName(event.platform);
  const existing = cards.get(key);
  if (!existing) {
    cards.set(key, {
      postId: event.postId,
      text: cardText(event.title, event.preview),
      networks: [network],
      at: event.at,
      failedJobs: event.status === "failed" ? [event.id] : [],
      cancellable: event.status === "scheduled",
    });
    return;
  }
  if (!existing.networks.includes(network)) {
    existing.networks.push(network);
  }
  if (existing.at === null || event.at < existing.at) {
    existing.at = event.at;
  }
  if (event.status === "failed") {
    existing.failedJobs.push(event.id);
  }
  if (event.status === "scheduled") {
    existing.cancellable = true;
  }
}

export function buildBoard(calendar: CalendarData, review: ReviewPost[]): Record<ColumnKey, Card[]> {
  const board: Record<ColumnKey, Card[]> = { draft: [], review: [], scheduled: [], published: [] };

  // A post waiting for approval has no jobs either; it belongs in review only.
  const inReview = new Set(review.map((r) => r.post_id));
  const drafts = calendar.unscheduledDrafts.filter((d) => !inReview.has(d.postId));
  board.draft = drafts.map((d) => ({
    postId: d.postId,
    text: cardText(d.title, d.preview),
    networks: [],
    at: null,
    failedJobs: [],
    cancellable: false,
  }));
  board.review = review.map((r) => ({
    postId: r.post_id,
    text: cardText(r.title, r.preview),
    networks: [],
    at: null,
    failedJobs: [],
    cancellable: false,
  }));

  const byColumnAndPost = new Map<string, Card>();
  for (const event of calendar.events) {
    if (columnFor(event.status) !== null) {
      addEvent(byColumnAndPost, event);
    }
  }
  for (const [key, card] of byColumnAndPost) {
    const column = key.slice(0, key.indexOf(":")) as ColumnKey;
    board[column].push(card);
  }

  // Scheduled: soonest first. Published: newest first.
  board.scheduled.sort((a, b) => (a.at ?? "").localeCompare(b.at ?? ""));
  board.published.sort((a, b) => (b.at ?? "").localeCompare(a.at ?? ""));
  return board;
}
