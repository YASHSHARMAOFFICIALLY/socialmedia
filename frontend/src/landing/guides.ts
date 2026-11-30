// /guides/<slug>: how-to pages for real searches ("how to schedule LinkedIn posts").
// Facts only from backend/docs/PROGRESS.md, backend/docs/mcp.md and seo-pages.ts. Today an assistant
// (MCP) or the CLI writes text drafts and schedules them; threads, polls, media, YouTube uploads and
// per-account captions need the REST API. Each guide says which path does what, so no step promises
// a screen that does not exist. Only networks without a pending platform review get a guide.

import type { Faq, Hub } from "./seo-pages";

export type Guide = {
  slug: string;
  /** Short name for breadcrumbs and footer links. */
  name: string;
  title: string; // <title> and h1
  description: string; // meta description and intro
  steps: string[];
  /** Limits and behaviour worth knowing before you rely on it. */
  notes: string[];
  faqs: Faq[];
  related: { href: string; label: string }[];
};

/** The day these guides were written or last checked against the product. */
export const guidesUpdated = "30 November 2026";

const apiDocs = "https://api.postrally.app/docs";
const confirmStep =
  "Check the preview. Nothing is published or scheduled until you confirm it, and the confirmation code expires after ten minutes.";
const assistantFaq: Faq = {
  q: "Can Claude or ChatGPT schedule it without asking me?",
  a: "No. The assistant shows a preview first, and scheduling needs the confirmation code from that preview. Asking twice never posts twice.",
};

export const guides: Guide[] = [
  {
    slug: "schedule-linkedin-posts",
    name: "Schedule LinkedIn posts",
    title: "How to schedule LinkedIn posts",
    description:
      "Schedule posts on your personal LinkedIn profile with PostRally: write the post, pick a time in your timezone and confirm. Company pages are not supported yet.",
    steps: [
      "Create a free PostRally account and connect your LinkedIn profile. The connection runs through LinkedIn's own sign-in page.",
      "Ask Claude, ChatGPT or Cursor to draft the post for your LinkedIn account, or create it through the REST API if it has images or a video.",
      "Give the time in your own words, for example Tuesday 9:00 in Europe/London.",
      confirmStep,
    ],
    notes: [
      "Posts go to your personal profile. Company pages need partner approval from LinkedIn, so they are not supported yet.",
      "Text, one or more images, or a video. Polls, documents and articles are not supported.",
      "LinkedIn post stats are not collected yet: they need the same LinkedIn partner approval.",
      "If your workspace uses approvals, the post waits for a reviewer before it can be scheduled.",
    ],
    faqs: [
      {
        q: "Can I schedule posts to a LinkedIn company page?",
        a: "Not yet. Posting to company pages needs partner approval from LinkedIn. PostRally schedules posts on your personal profile.",
      },
      {
        q: "Does LinkedIn have its own scheduler?",
        a: "Yes, LinkedIn lets you schedule a post when you write it. PostRally is for when the same post also goes to X, Bluesky or your other networks, or when you want to schedule it from an AI assistant.",
      },
      assistantFaq,
    ],
    related: [
      { href: "/channels/linkedin", label: "LinkedIn post scheduler" },
      { href: "/guides/post-to-multiple-social-networks", label: "How to post to several social networks at once" },
      { href: "/integrations/claude", label: "Schedule social media posts from Claude" },
    ],
  },
  {
    slug: "schedule-x-threads",
    name: "Schedule X threads and polls",
    title: "How to schedule X (Twitter) threads and polls",
    description:
      "Schedule single posts, threads and polls on X with PostRally. Every post in a thread is checked against the 280-character limit before it goes out.",
    steps: [
      "Create a free PostRally account and connect your X account. The connection runs through X's own sign-in page.",
      "For a single post, ask Claude, ChatGPT or Cursor to draft it for your X account.",
      `For a thread or a poll, create the post through the REST API: a thread is a list of posts, a poll is its options and duration. The fields are in the API docs at ${apiDocs}.`,
      "Pick the time in your timezone.",
      confirmStep,
    ],
    notes: [
      "Each post is checked against X's 280-character limit before it is scheduled.",
      "An AI assistant drafts single text posts. Threads and polls go through the REST API for now.",
      "Two posts to the same account less than five minutes apart get a clash warning.",
      "A post more than six hours overdue is never published silently. You decide whether to retry it.",
    ],
    faqs: [
      {
        q: "Can I schedule a whole thread at once?",
        a: "Yes, through the REST API. The thread goes out as one scheduled post, with each part checked against the 280-character limit first.",
      },
      {
        q: "Can I schedule a poll on X?",
        a: "Yes, through the REST API. You set the options and how long the poll stays open, and it goes out at the time you picked.",
      },
      assistantFaq,
    ],
    related: [
      { href: "/channels/x", label: "X (Twitter) scheduler" },
      { href: "/integrations/api", label: "Social media scheduling API" },
      { href: "/guides/schedule-posts-in-another-timezone", label: "How to schedule posts in another timezone" },
    ],
  },
  {
    slug: "schedule-youtube-videos",
    name: "Schedule YouTube videos",
    title: "How to schedule YouTube videos with a custom thumbnail",
    description:
      "Upload a YouTube video with its title, description and thumbnail through PostRally, set the release time, and track views and watch time afterwards.",
    steps: [
      "Create a free PostRally account and connect your YouTube channel. The connection runs through Google's own sign-in page.",
      "Upload the video and the thumbnail to your PostRally media library through the REST API.",
      "Create the post with the title and description, then set the release time in your timezone.",
      confirmStep,
    ],
    notes: [
      "The video uploads ahead of time and goes public at the release time you set. An interrupted upload to YouTube resumes where it stopped.",
      "If the custom thumbnail fails, the video is still published. You can set the thumbnail again afterwards.",
      "Views, watch time, average view duration and subscribers gained are collected per video.",
      "Shorts upload like any other video: there is no Shorts-specific handling yet.",
    ],
    faqs: [
      {
        q: "Can I set a custom thumbnail?",
        a: "Yes. Upload it with the video. A failed thumbnail never stops the video from going out.",
      },
      {
        q: "Can I schedule a YouTube video from Claude or ChatGPT?",
        a: "Not the upload itself: an assistant drafts text posts. Upload the video through the REST API, then you can ask the assistant how it performed.",
      },
      {
        q: "Which YouTube stats does PostRally show?",
        a: "Views, watch time, average view duration, shares and subscribers gained, per video.",
      },
    ],
    related: [
      { href: "/channels/youtube", label: "YouTube video scheduler" },
      { href: "/integrations/api", label: "Social media scheduling API" },
      { href: "/guides/post-to-multiple-social-networks", label: "How to post to several social networks at once" },
    ],
  },
  {
    slug: "post-to-multiple-social-networks",
    name: "Post to several networks",
    title: "How to post to several social networks at once",
    description:
      "Write one post, send it to X, LinkedIn, Bluesky, Mastodon, Telegram and more, and change the caption for each network before it is scheduled.",
    steps: [
      "Create a free PostRally account and connect the accounts you post to. The free plan includes three.",
      "Ask Claude, ChatGPT or Cursor to draft the post for those accounts. Each one gets its own copy of the text.",
      "To give a network its own caption, title, hashtags or media, edit that account's version through the REST API.",
      "Check the preview: it lists each destination and anything that would block it, such as a post over that network's character limit.",
      "Confirm, and each version goes out at the time you picked.",
    ],
    notes: [
      "Each version is checked against its own network's limits, not the strictest one.",
      "A destination with a problem is listed with the reason, so you fix that one before scheduling.",
      "Likes and comments add up across networks. Views stay per network, because each one counts them differently.",
    ],
    faqs: [
      {
        q: "Does every network get exactly the same post?",
        a: "Only if you want it to. Each account has its own version, so you can change the caption, title, hashtags or media for one network without touching the others.",
      },
      {
        q: "What happens if the post is too long for one network?",
        a: "The preview shows that destination as blocked, with the reason. The other destinations are not affected.",
      },
      {
        q: "How many accounts can I post to?",
        a: "Three on the free plan, 10 on Starter, 30 on Pro and 100 on Agency.",
      },
    ],
    related: [
      { href: "/channels", label: "All 11 networks" },
      { href: "/guides/schedule-linkedin-posts", label: "How to schedule LinkedIn posts" },
      { href: "/pricing", label: "PostRally pricing" },
    ],
  },
  {
    slug: "schedule-posts-in-another-timezone",
    name: "Schedule in another timezone",
    title: "How to schedule social media posts in another timezone",
    description:
      "Schedule a post for 9:00 in New York, London or Kolkata without converting the time yourself. PostRally handles daylight saving changes.",
    steps: [
      "Create a free PostRally account and connect your accounts.",
      "Draft the post with Claude, ChatGPT or Cursor, or through the REST API.",
      "Give the local time and the city or timezone, for example 9:00 on 12 March in America/New_York.",
      confirmStep,
    ],
    notes: [
      "PostRally works out the exact moment for that date, daylight saving included, so a post set for 9:00 goes out at 9:00 local time.",
      "A time that does not exist on a daylight saving day, such as 2:30 when clocks jump forward, is refused instead of guessed.",
      "A time that happens twice when clocks go back uses the first one and tells you so.",
      "Posts can be scheduled from one minute to one year ahead. Repeating posts (daily, weekly or monthly) keep the same local time.",
    ],
    faqs: [
      {
        q: "Do I have to convert the time myself?",
        a: "No. Give the local time and the timezone, and PostRally works out the exact moment.",
      },
      {
        q: "What happens when daylight saving time starts or ends?",
        a: "The post keeps its local time. If you pick a time that is skipped when clocks jump forward, PostRally refuses it and asks for another, so nothing goes out an hour off.",
      },
      {
        q: "Can I schedule a post that repeats every week?",
        a: "Yes, through the REST API: daily, weekly or monthly, at the same local time, with an end date or a number of repeats.",
      },
    ],
    related: [
      { href: "/guides/schedule-x-threads", label: "How to schedule X threads and polls" },
      { href: "/integrations/chatgpt", label: "Schedule social media posts from ChatGPT" },
      { href: "/integrations/api", label: "Social media scheduling API" },
    ],
  },
];

export const guidesHub: Hub = {
  path: "/guides",
  title: "Guides",
  description:
    "Step-by-step guides for scheduling posts with PostRally: LinkedIn, X threads, YouTube videos, several networks at once and other timezones.",
  links: guides.map((g) => ({ href: `/guides/${g.slug}`, label: g.title, description: g.description })),
};
