# REM · Real Estate by Marion

**A client-facing home search for Marion's buyers.** Buyers create a free account and describe the
home they want once: location, living space (a min and max for beds, baths and square footage),
budget, land and timeframe. Every morning they get up to 5 new matching homes by email and on their
dashboard (*Listings*), where they can move a home to their cart, remove it, or pause the emails at
any time; a showing is requested from the cart. Marion gets a live client spreadsheet and a
follow-up task list, so no lead or showing request slips through.

**Live site:** https://rem-app-five.vercel.app

> Listings are **sample data** (300 made-up homes around Fayetteville, NC) until Marion's MLS/IDX
> feed is connected.

## What it does

| Buyer | Marion (agent) |
| --- | --- |
| Free sign-up (name, email, phone, password) with email confirmation | Sortable client table: criteria, timeframe, activity |
| Home criteria form — location (city/state/neighborhood), living space (min/max beds and baths, a square-footage range, land), a price range (Min/Max dropdowns, $100k–$1M, with "No min" and "No budget") and timeframe — with errors shown beside each field; North Carolina is the only searchable state, the rest greyed out | Follow-up tasks created automatically (new client, search changed, showing request, client note, paused, home added) |
| First 5 homes right away, then 5 new ones each morning; a new batch right away when the search changes | Showing requests with status (requested → scheduled → completed, or declined / cancelled with a reason) |
| Listings: Move to Cart · Remove · Restore. My Cart: Request showing · Remove | Download the client list as CSV for Excel/Sheets |
| **Add a home** they found: search Marion's listings by address, street, neighborhood or city, or type it in (address, city, state, price, beds and baths required; the rest optional) | Told by a task when a client adds a home ("Look into…" for ones not in her listings) |
| Sees Marion's answer on a showing: card, home page and folder show *declined/cancelled* with the reason | **Deny or cancel a showing** with a reason (home removed, home sold, listing cancelled, under contract) and an optional message; the client gets it as a folder note and by email |
| A detail page for every home (`/homes/[id]`) | "Send today's homes now" button |
| Pause / resume daily homes anytime | Opens any client's folder |
| **Client folder** shared with Marion: home thumbnails, showings, and notes both sides can post, edit and delete | Private tasks the client never sees |

Sign-up, login, the criteria form, the add-a-home form and Marion's deny/cancel form check every
field on the server and show the problem right under that field (red border, ⚠ message, linked
for screen readers), with a short summary by the button. What was typed stays in the form, except
passwords. Phone is required at sign-up and must be a 10-digit US number in any common format
(`910-555-0123`, `(910) 555-0123`, `+1 910 555 0123`). A wrong email or password gives one general
message, so the login page doesn't reveal which emails have accounts.

**Forgot your password?** A link on the login page opens `/forgot-password`, where entering the
phone number on an account and a new password resets it. The number is only a lookup key, matched
by its digits so any format works; the reset runs server-side with the admin client, refuses
unknown numbers, and refuses a number shared by more than one account. Because nothing but the
number is checked, this is **only as private as the phone number is** — enough for this demo, not
a design for real client data (see the security note below). Login confirms with a banner.

**Homes a buyer adds** join their list like delivered ones (favorite, remove, showing, detail page,
folder) with an *Added by you* badge. A typed-in home is private to that buyer and Marion: it's never
matched to other buyers, never appears in search or the area lists, and gets no public link preview.
Facts left blank show as "Not added".

**One market for now.** Marion serves North Carolina, so NC is the only selectable state in the
search and add-a-home forms; every other state is greyed out, and the server rejects any other
state even if the form is bypassed. Opening another market is a one-line change to
`SEARCHABLE_STATE_CODES` in `lib/states.ts`.

**What the buyer sees in the nav:** *Search* (their criteria), *Listings* (their homes, grouped
into the newest batch and older ones) and *My Cart* (their folder of favorites and showings).

Every list has four distinct states: placeholder cards while loading, an error screen with
**Try again** if loading fails, a clear empty state with a next step, and the normal list.
Unknown pages get a branded 404.

**Link previews:** every home page (`/homes/[id]`) has its own title, description and a 1200×630
preview image (`app/homes/[id]/opengraph-image.tsx`) showing that home's address, price, beds,
baths, size and land. Pasting a link into iMessage, Slack or Facebook shows that card. Previewers
aren't logged in, so the image reads from `listing_preview`, a database function that returns only
those public facts, and only for active listings. Buyer data stays private.

## Built with

Next.js 16 (App Router, Server Components, Server Actions, Route Handlers) · TypeScript ·
Supabase (Postgres, Auth, Row Level Security) · Resend (email) · Vercel (hosting and Cron).

## Set it up

### 1. Supabase (database and logins)
1. Create a free project at [supabase.com](https://supabase.com).
2. **SQL Editor** → paste and run `supabase/schema.sql`, then `supabase/seed-listings.sql`.
   `schema.sql` is safe to re-run after updates; `seed-listings.sql` replaces all listings and
   the homes already sent.
3. **Project Settings → API Keys**: copy the URL, the publishable key and a secret key.
4. **Authentication → URL Configuration**: set *Site URL* to your live address
   (`https://rem-app-five.vercel.app`) and add to *Redirect URLs*:
   `https://rem-app-five.vercel.app/**` and `http://localhost:3000/**`.

### 2. Environment
```bash
cp .env.example .env.local   # then fill in the values
npm install
npm run dev                  # http://localhost:3000
```
Email is optional: without `RESEND_API_KEY` the app logs "email skipped" instead of sending.

### 3. Make Marion the agent
Sign up with Marion's email, then run this in the Supabase SQL Editor:
```sql
update public.profiles set role = 'agent' where email = 'marion@example.com';
```
She'll land on **Clients & tasks** (`/agent`) when she logs in.

### 4. Deploy (Vercel)
The repo is connected to Vercel, so every push to `main` deploys automatically. For a new copy:
import the repo in Vercel, add the same environment variables (with `NEXT_PUBLIC_SITE_URL` set to
the live URL), and deploy. `vercel.json` runs the daily batch at 12:00 UTC (7 AM Eastern), and
Vercel sends `CRON_SECRET` automatically. To run it by hand:
```bash
curl -H "Authorization: Bearer $CRON_SECRET" https://rem-app-five.vercel.app/api/cron/daily-batch
```

## API

Routes use the login cookie and send `Cache-Control: private, no-store`. They return JSON, except
the CSV export; the daily job takes `CRON_SECRET` instead of a login.

| Method | Route | Does | Success | Errors |
| --- | --- | --- | --- | --- |
| `GET` | `/api/homes` | The buyer's homes, newest batch first, plus the latest showing for each (`showings: { [listingId]: { status, close_reason } }`). The dashboard renders this on the server. | `200` | `401` logged out · `403` agent |
| `GET` | `/api/notes?clientId=…` | A folder's notes, newest first | `200` | `400` no clientId · `401` · `403` not your folder |
| `POST` | `/api/notes` | Add a note. Body: `{ "clientId", "body" }` | `201` | `400` empty or over 2,000 characters · `401` · `403` |
| `GET` | `/api/notes/[id]` | One note | `200` | `401` · `404` |
| `PATCH` | `/api/notes/[id]` | Change a note's text (author only). Body: `{ "body" }` | `200` | `400` · `401` · `404` missing or not yours |
| `DELETE` | `/api/notes/[id]` | Delete a note (author only) | `204` | `401` · `404` missing or not yours |
| `GET` | `/api/cron/daily-batch` | Sends every active buyer's daily homes | `200` | `401` without `CRON_SECRET` |
| `GET` | `/agent/export` | Client list as CSV (agent only) | `200` | `403` |

A note that isn't yours returns `404`, the same as one that doesn't exist, so note ids can't be probed.

## How it's organized

```
app/
  page.tsx                 Landing page
  layout.tsx               Shared header and footer for every page
  not-found.tsx            Branded 404
  error.tsx                Catch-all error screen with Try again (pages without their own)
  signup/, login/          Account forms with inline errors → auth/actions.ts
  forgot-password/         Reset a password by phone number → auth/actions.ts
  auth/confirm/route.ts    Email confirmation link
  criteria/                Home-criteria form         → criteria/actions.ts
  dashboard/               Buyer's homes and pause    → dashboard/actions.ts
    loading.tsx, error.tsx Loading and error screens
  homes/[id]/              Home detail page, with its own loading.tsx and error.tsx
    opengraph-image.tsx    Per-home link-preview image
  homes/add/               Find a listing or type in a home → homes/add/actions.ts
  folder/[clientId]/       Client folder shared by buyer and Marion
    NotesPanel.tsx         Notes widget: loads /api/notes in the browser, own loading/error/empty states
  agent/                   Marion's tasks, showings (deny/cancel), clients → agent/actions.ts
  agent/export/route.ts    CSV download
  api/homes/route.ts       GET the buyer's homes
  api/notes/               Notes CRUD (route.ts and [id]/route.ts)
  api/cron/daily-batch/    Daily job endpoint
components/                Header, house pictures, setup notice, FieldError (inline form errors)
lib/
  auth.ts                  Who's logged in; requireUser / requireAgent
  homes.ts                 A buyer's homes and one home's details
  listing-preview.ts       Public facts for link previews (cached for an hour)
  notes.ts, note-rules.ts  Note reads and writes; rules shared by browser and API
  showing-rules.ts         Showing statuses, deny/cancel reasons and the message the client gets
  format.ts                Prices, facts and places (handles facts a buyer left blank)
  folder.ts                Everything in a client folder
  batch.ts                 Picks and delivers 5 homes per client
  agent-data.ts            Builds the client spreadsheet rows
  email.ts, html.ts        Daily-homes and showing-update emails via Resend; HTML escaping
  supabase/server.ts       Database clients (user and admin)
proxy.ts                   Keeps the login session fresh
next.config.ts             Cache Components, partial prefetching, inline page CSS
supabase/schema.sql        Tables, security rules, matching functions
scripts/generate-listings.mjs  Regenerates the sample listings
```

Pages are Server Components that fetch on the server; small `"use client"` components handle
clicks and typing. The one exception is the folder's notes panel, a client widget that calls
`GET /api/notes?clientId=…` itself. It shows a skeleton while loading, an error with a **Try again**
button, an empty message, or the list. After a post, edit or delete it reloads in place; if that
reload fails, the notes already on screen stay and a small retry line appears above them. In My Cart
the buyer's thread is split into **Sent Messages** (their own) and **Reply from Agent** (Marion's);
Marion sees a single list. Each side can edit or delete only its own messages. The browser tab reads
*My Cart* for the buyer and *Client folder* for Marion, and the home cards match in both views.

**Page styles are inlined** (`experimental.inlineCss` in `next.config.ts`). Links load the next
page ahead of time so clicks feel instant. With separate CSS files, that also preloaded the next
page's stylesheet, and browsers warned in the console that it "was preloaded … but not used". Now
each page carries its CSS in a `<style>` tag, so loading any page directly gives a clean console.
The cost is a few KB more per page (compressed, Home is about 12 KB instead of 6 KB). One harmless
warning can still appear once after clicking the logo back to Home. Errors from `content.js` come
from browser extensions, not this app.

## How it's checked

Before each push: `npx tsc --noEmit`, `npx eslint`, and `npx next build` must pass. Then the
change is tried in a real browser (Playwright) against the dev server and, after the deploy, the
live site.

- **Every URL**, logged out, as a buyer and as the agent: public pages load; private pages send
  logged-out visitors to **Log in**; buyers can't open Marion's pages and Marion is sent from buyer
  pages to `/agent`; unknown pages and homes get the branded 404; APIs return the codes in the table
  above; link-preview images load without a login.
- **Main flows**: sign-up and login errors under each field; criteria save (including the min/max
  beds, baths, square-footage range and price range); move to cart / remove / restore; request a showing from the
  cart; notes create → edit → delete (and still there after reload); add a
  home from the listings and by typing it in (with the now-required price, beds and baths); Marion
  denies a showing and the buyer sees the reason
  on the card, the home page and the folder.
  Password reset by phone: bad/unknown number refused, then the new password logs in and the old
  one no longer does (tested on a throwaway number, restored after).
- **The four list states**: normal, slow (placeholder cards), a broken API address (error screen
  with **Try again**) and no matches. The folder's notes panel gets the same four, plus a server
  error, no network and a failed reload after posting, by faking API responses in the browser.
- **Console**: each page is loaded and watched for errors and "preloaded but not used" warnings,
  and styles are checked after clicking between pages.
- **Database rules**: new SQL is first run twice (it must be safe to re-run) in a throwaway local
  Postgres (PGlite) and checked as different users: who can read and change what, and that bad
  values are refused.

Test accounts are made up (`@example.com`), and anything a test creates is deleted afterwards.
Marion's pages are checked with a temporary agent account (`rem-test-agent@example.com`) that is
created for the check and deleted right after, so the real agent login is never used. That check
only reads and sorts (no showings denied, tasks ticked or homes sent), so client data is unchanged.

## Security review

### Who can see what
Every table uses Row Level Security, so buyers can only read and change their own rows, and only
the agent can see everyone. Notes can be edited or deleted only by their author; the database
checks this too, not just the API. New deliveries are created only by the server's daily batch or
by two checked database functions for adding a home (`add_listing_to_my_homes`,
`add_my_own_home`); buyers can't write to the listings or deliveries tables directly. Only the
agent can deny or cancel a showing, and only with one of the four reasons.

### Password reset is phone-only (known tradeoff)
`/forgot-password` resets a password after the account's phone number is entered, with no
second check (no email link or texted code). So anyone who knows a user's phone number can take
over that account, the agent account included. This was a deliberate choice for a demo with made-up
data; for real client data it should send a reset link to the account's email or text a one-time
code. The reset itself is server-only (the admin key never reaches the browser) and won't touch a
number shared by two accounts.

### XSS and raw HTML
Buyers type text that other people later see (names, phone numbers, search areas, folder notes),
so every place that text is displayed was checked. That now includes homes buyers type in themselves
(address, city, neighborhood, note) and Marion's message when she denies or cancels a showing.

| Where text is shown | How it's protected |
|---|---|
| All pages (notes, names, addresses, agent tasks) | React escapes text before it reaches the page. The app never uses `dangerouslySetInnerHTML`, `innerHTML`, `eval` or `document.write` (checked with `grep`). |
| `mailto:` and `tel:` links | The link type is fixed in code, so user text can't turn a link into `javascript:`. React 19 also blocks `javascript:` links. |
| Emails (`lib/email.ts`): daily homes and showing updates | The one place we build HTML by hand. Every name, listing field and Marion's message goes through `escapeHtml` (`lib/html.ts`) first; prices and room counts are numbers. |
| JSON APIs (`/api/homes`, `/api/notes`) | Sent as `application/json` with `Response.json`, so browsers never run them as a page. |
| CSV export (`/agent/export`) | Cells starting with `=`, `+`, `-` or `@` get a leading `'`, so Excel or Sheets won't run them as formulas. Quotes are doubled. |
| Redirects | Every redirect goes to a fixed path in the app; none come from the URL, so links can't bounce people to another site. |

**Tested:** a note containing
`<script>…alert(1)</script> <img src=x onerror="alert(2)"> <a href="javascript:alert(3)">click</a>`
displays as plain text. No script ran, no alert appeared, and none of those tags exist on the page;
the HTML the server sends contains `&lt;script&gt;`.

**Not done yet:** a Content-Security-Policy header. It would add a second layer if a bug ever let
HTML through, but it needs per-request nonces with Next.js, so it's left for later.

## Using real listings later
Matching lives in one SQL function (`listing_matches` in `schema.sql`). To go live, load Marion's
IDX/RESO feed into the `listings` table on a schedule; nothing else has to change. To use a
different sample area, edit `AREAS` in `scripts/generate-listings.mjs` and run
`node scripts/generate-listings.mjs`.
