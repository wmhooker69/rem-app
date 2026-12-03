# REM · Real Estate by Marion

**A client-facing home search for Marion's buyers.** Buyers create a free account and describe the
home they want once: area, size, bedrooms, bathrooms, budget, land and timeframe. Every morning they
get up to 5 new matching homes by email and on their dashboard, where they can favorite, remove,
request a showing, or pause the emails at any time. Marion gets a live client spreadsheet and a
follow-up task list, so no lead or showing request slips through.

> Listings are **sample data** (300 made-up homes around Fayetteville, NC) until Marion's MLS/IDX
> feed is connected.

## What it does

| Buyer | Marion (agent) |
| --- | --- |
| Free sign-up with email confirmation | Sortable client table: criteria, timeframe, activity |
| Home criteria form (city/state/neighborhood, sq ft, beds, baths, budget, land, timeframe) | Follow-up tasks created automatically (new client, search changed, showing request, paused) |
| First 5 homes right away, then 5 new ones each morning | Showing requests with status (requested → scheduled → completed) |
| Favorite · Remove · Restore · Request showing | Download the client list as CSV for Excel/Sheets |
| Pause / resume daily homes anytime | "Send today's homes now" button |

## Built with

Next.js 16 (App Router, Server Actions) · TypeScript · Supabase (Postgres, Auth, Row Level Security)
· Resend (email) · Vercel Cron.

## Set it up

### 1. Supabase (database and logins)
1. Create a free project at [supabase.com](https://supabase.com).
2. **SQL Editor** → paste and run `supabase/schema.sql`, then `supabase/seed-listings.sql`.
3. **Project Settings → API Keys**: copy the URL, the publishable key and a secret key.
4. **Authentication → URL Configuration**: set *Site URL* to `http://localhost:3000` (your Vercel
   URL later) and add `http://localhost:3000/auth/confirm` to *Redirect URLs*.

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
Import the repo in Vercel, add the same environment variables (with `NEXT_PUBLIC_SITE_URL` set to
the live URL), and deploy. `vercel.json` runs the daily batch at 12:00 UTC (7 AM Eastern). Vercel
sends `CRON_SECRET` automatically. To run it by hand:
```bash
curl -H "Authorization: Bearer $CRON_SECRET" https://YOUR-SITE/api/cron/daily-batch
```

## How it's organized

```
app/
  page.tsx                 Landing page
  signup/, login/          Account forms        → auth/actions.ts
  auth/confirm/route.ts    Email confirmation link
  criteria/                Home-criteria form   → criteria/actions.ts
  dashboard/               Buyer's homes, pause → dashboard/actions.ts
  agent/                   Marion's tasks, showings, clients → agent/actions.ts
  agent/export/route.ts    CSV download
  api/cron/daily-batch/    Daily job endpoint
lib/
  auth.ts                  Who's logged in; requireUser / requireAgent
  batch.ts                 Picks and delivers 5 homes per client
  agent-data.ts            Builds the client spreadsheet rows
  email.ts                 Daily email via Resend
  supabase/server.ts       Database clients (user and admin)
proxy.ts                   Keeps the login session fresh
supabase/schema.sql        Tables, security rules, matching functions
scripts/generate-listings.mjs  Regenerates the sample listings
```

## Security review

### Who can see what
Every table uses Row Level Security, so buyers can only read and change their own rows, and only
the agent can see everyone. New deliveries are created only by the server. Notes can be edited or
deleted only by their author; the database checks this too, not just the API.

### XSS and raw HTML
Buyers type text that other people later see (names, phone numbers, search areas, folder notes),
so every place that text is displayed was checked.

| Where text is shown | How it's protected |
|---|---|
| All pages (notes, names, addresses, agent tasks) | React escapes text before it reaches the page. The app never uses `dangerouslySetInnerHTML`, `innerHTML`, `eval` or `document.write` (checked with `grep`). |
| `mailto:` and `tel:` links | The link type is fixed in code, so user text can't turn a link into `javascript:`. React 19 also blocks `javascript:` links. |
| Daily email (`lib/email.ts`) | The one place we build HTML by hand. Every name and listing field goes through `escapeHtml` (`lib/html.ts`) first; prices and room counts are numbers. |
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
