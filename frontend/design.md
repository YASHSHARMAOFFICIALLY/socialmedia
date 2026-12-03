# Variant 2: Hills photo hero + product-first light

References (chosen by the user, studied live on 2026-11-14): meetribbon.app and tapmac.app heroes.
Both use a full-bleed landscape behind a big serif headline with italic accent words, one button,
and a tiny mono meta line. The composer screen hangs over the hero's bottom edge so the product shows above the fold.

Design read: product landing for creators, small teams and developers. Dial: ENERGY 3 hero / 2 page,
RHYTHM 2, MOTION 2 (hero story plays once, page is calm).

## Hero: the story in one picture
Full-bleed photo: green hills, wildflowers, big cloudy sky ("Wide Cinematic Surreal Landscape",
imageory.in, public/hero-hills.jpg, 1279x720). White headline in the sky, with the category line under it
("Social media scheduler for Instagram, X, LinkedIn and 8 more networks."). The eleven networks sit in one
quiet row of white app-icon tiles under the button at every width (2 Dec 2026: the scattered named tags
outshouted the headline and left Telegram out). The hero is short enough that the top half of the composer
shows above the fold at 1280x720.
Birds glide across the top (sky-life.tsx).

Readability (distribution.studio technique): the photo goes soft-focus behind the text (backdrop blur 18px in
the same oval), then a faint oval of clear sky in the photo's own blue (#0566ad to #0a6fb6, 75% opacity,
620px wide below 1024px, 66% above, full strength on phones) sits behind the text only, cut off above
the horizon. Body copy is 24px from sm up, which WCAG counts as large text (3:1), so the oval stays
faint. Measured, text hidden, worst pixel: 1280px headline 3.5:1, body 3.1:1 (blur alone: 1.2:1); 375px headline 5.6:1,
body (20px, needs 4.5) 5.4:1. The small note line was removed from the hero (the FAQ and the
assistants section cover both facts).
Tried and rejected: a flat blue patch, a graduated sky with glowing letters, a clear-sky field photo.
The real fix is still a photo with clear sky behind the text, as Ribbon and TapMac have.

## Palette
Hero: hills photo, soft-focus sky behind the text, white text, white button with play icon, named network
tags. Under it, an animated composer (src/landing/stageshow/composer-demo.tsx, built with the
stageshow kit, MIT): the X tab turns the post into a thread, the three checks tick, Schedule confirms
"3 posts scheduled". No plate: the window sits on the photo and fades into the white page below
the payoff. Phones get a redesign (just the schedule panel). Browser-only, with its space reserved
(CLS 0). Kit vendored in src/landing/stageshow/kit, excluded from lint.

Page (below hero):
| Token | Value | Use |
|---|---|---|
| paper | #ffffff | page background (pure white) |
| surface | #ffffff | cards and product screens |
| line | #e7e7ea | 1px borders (neutral: no warm or milky tint anywhere) |
| ink | #111113 | text, primary button |
| muted | #5b5b62 | secondary text (6.7:1 on paper) |
| signal | #e5531a | small orange marks only: dots, active tab |
| signal-soft | #fdede5 | chip backgrounds |
| ok | #1d7a45 | checks, always with text |

## "Try it" bento (sections/assistants.tsx)
Pattern from a reference bento (github.com/Sam721166/timmo, no licence: pattern copied, code written
fresh). Cards are pure white (#ffffff) with a hairline; colour lives only in the widgets inside
(brand colours, heatmap, status badges, time-of-day chips). Each card has a label and a status pill
on top, a working widget in the middle and its actions at the bottom: assistant (pick app and prompt,
confirm twice to see the replay), team approval (approve, then edit to send it back), best-time
heatmap per network (example data, labelled), per-network limits (type to test), and one 10:00 shown
across four cities with time-of-day colours. CLI and webhooks moved to "And the rest".
The site has one theme: pure white, no dark mode (`dark:` only matches a `.dark` class never set).

## Type
- Headlines everywhere: Instrument Serif, italic for the accent phrase (Ribbon "*shrinking*", TapMac "*taps*").
- Body and UI: Inter. Code and the hero meta line: Geist Mono, uppercase, wide tracking (TapMac's
  "FREE · V0.1.0 · 473 KB" line, used once).

## Below the hero
Hero (composer hangs from it), then the "Try it" bento, split text + screen sections,
TapMac card grid, plain feature list, FAQ (title left, questions right), footer. Cards: white, hairline
border, no shadow. Product screens are the only elements with a shadow.

## Motion
Hero: planes fly once on load and billboards light as each lands, a few stars twinkle. Off with
reduced motion (billboards show lit). Page: Lenis smooth scroll and hover colours only.
Analytics demo totals stay blank until they have their value (a rolling 0 read as "no comments").

## Footer and search pages
Postiz/Ribbon SEO footer, light: brand block with "Ask AI about PostRally" (ChatGPT, Claude, Perplexity,
Grok links that open the assistant with a 10-line fact prompt), then columns with brand glyphs:
PostRally (sections), Use it from (/integrations/*), Networks (/channels/*), For AI and search
(llms.txt, sitemap). Every link opens a real page: 5 integration and 11 network pages are generated
from src/landing/seo-pages.ts with their own title, description and canonical URL, plus
sitemap.xml, robots.txt and llms.txt. Compare and guide pages come later and are not linked yet.
Set NEXT_PUBLIC_SITE_URL at deploy (falls back to localhost).

## Compare pages (/vs/buffer, /vs/hootsuite, /vs/later, /vs/postiz)
Data in src/landing/seo-pages.ts (`comparisons`). Rules: pricing models only, never prices
(third-party price lists disagree); every page says where the other tool is stronger; sources
listed with the date checked (15 Nov 2026), each link verified to load. Linked from the footer's
Compare column, the sitemap and llms.txt.

## Product screens and "What is PostRally?"
Brand glyphs (components/brand-glyph.tsx, shared with the footer) on calendar chips and analytics
rows; analytics bars in each network's colour; amber = waiting on a person, sky = repeats.
"What is PostRally?" shows the eleven networks as logo chips instead of a repeated sentence.

## Stickers (stick-it-up, MIT)
Two pixel stickers beside the "Try it" heading (desktop only, decorative, peel on hover).
Imported by name from one local file (components/heading-stickers.tsx) and lazy-loaded: 29 KB,
after the page. Importing the package by name inside dynamic() pulls in all 10 MB, so don't.
Don't use the stickers of real people or other studios' characters.

## Phone check (375px)
Home, login, signup, integration, network and compare pages: no sideways scroll; tap targets
at least 40px.

## Signed-in app (/dashboard)
Layout after Studio Admin (arhamkhnz/next-shadcn-admin-dashboard, MIT): collapsible shadcn sidebar
(base-nova, so base-ui like the rest of the site, not Studio's Radix files), workspace switcher on top,
thin header with the sidebar toggle. Same white page and Inter/Instrument Serif type as the landing.
`.app-theme` (globals.css) gives shadcn its own meaning of `muted` (light surface, not the landing's grey
text) and makes primary buttons ink: white on the orange brand is 3.76:1, under AA. Orange stays for small marks.
Screens: Posts (read-only board: Drafts, In review = pending approval requests, Scheduled, Published,
30 days either side of today), Calendar (month grid on md+, agenda list on phones; toolbar after Studio
Admin's calendar header, own grid instead of its FullCalendar dep), Analytics (Studio Admin KPI strip,
followers line, per-network and top-post tables in cards; only API "comparable" metrics are summed, each
with its caveat), New post (one box: textarea + footer bar, account chips, Draft / Later / Now; backend
validates per network and a rejected post stays a draft, retry updates the same post), and Accounts
(connect by OAuth or credentials, reconnect, two-step disconnect). Charts: no draw-in animation.
Free registry parts in the app (docs/ui-library-review.md), recoloured from their blue to ink + brand orange:
Kokonut `platform-picker` (Add a network; we added `unavailable` and a `renderForm` slot for credential
networks), `ai-post` (composer live preview, per-network character limits from backend rules), `metric-card`
(interactions gained by network, 7/30 days; shows "No earlier data" instead of a fake 0.0%),
`stacked-empty-state` (every empty and signed-out state), `promise-toast` (every action: loading, done, the
server's reason, Retry; side effects run inside the task so Retry repeats them). Magic UI `blur-fade` (page
entrances) and `number-ticker` (KPIs). Board cards take Cult `kanban-board`'s motion and column icons, not its
drag (a post can't move freely between states). All need only `motion`.
Animate UI (MIT + Commons Clause, fine inside the app): animated sidebar icons (send, square-kanban,
alarm-clock, chart-line, plug-zap, badge-check) that play when the whole row is hovered, and Base UI tabs as
the `Segmented` control (composer When, billing period and currency; arrow keys select). Its files are
lint-ignored as vendored, like stageshow. Cult `dynamic-island` is the publishing island in the header:
idle, next post, publishing now, just posted (10 min) or failed (last 24 h), polled every 15 s from the
calendar; logic in island.ts with island.check.ts. Its squircle clip-path was removed (defs not shipped). The session cookie is on
the API host, so the shell checks the session in the browser; signed-out visitors (or an expired session) stay on the page: same frame and sidebar, "Sign up" / "Log in" on the right of the header, a one-line "what this page is for" per section; login returns via ?next=.
