# OneDigest

Pick the topics you care about and get one email every morning at 7:00 AM Eastern that summarizes what was published about each of them in the previous 24 hours, with a link to every source.

Live at https://onedigest.vercel.app

## How it works

1. **Sign up** with just an email address. No password.
2. **Pick topics.** Choosing one suggests close relatives: pick Finance and you are offered Crypto, Stock Market, Economy and more. You can also add your own (a brand, a team, a company).
3. **Get the brief.** Each morning one email arrives with a section per topic. Each section opens with a short introduction to the day, and every story has a descriptive headline, a short summary and its sources.
4. **Go deeper when you want to.** Each story links to an in-depth version: a longer write-up based on the full source articles, for when you want more than the summary without reading the originals. It opens on the web version of your brief, where every story can be expanded in place.
5. **Change your mind any time.** Every email carries a private link for changing topics, pausing, or unsubscribing.

## What happens each morning

```
Vercel Cron, 10:00 UTC (5–6 AM Eastern)
        |
GET /api/cron/daily
        |
For each topic anyone follows:
  fetch the topic's publisher feeds + a Google News search (last 24h)
  de-duplicate, then have Claude pick and summarize the top stories,
  citing the articles each summary is based on
  read the cited articles in full and write an in-depth version of each story
        |
For each subscriber:
  build one email from their topics
  hand it to Resend, scheduled for exactly 7:00 AM America/New_York
```

- The job runs a little early and the email is *scheduled* for 7:00, so delivery time does not depend on when the job happens to start, and daylight saving time is handled.
- Each topic is summarized once per day and shared by everyone who follows it.
- A subscriber is never sent two briefs for the same date, so the job is safe to run twice.
- The in-depth version is only offered for stories whose source articles could be read. Paywalled pages and Google News links are skipped.
- Mail apps such as Gmail cannot show collapsible text, so the email links to the web version of the brief, which opens with that story already expanded.
- Without an Anthropic API key the brief still goes out, using the excerpt each publisher puts in its feed instead of a written summary.

## Technology

| Layer | Technology |
|---|---|
| Framework | Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4 |
| Database | PostgreSQL via Prisma 7 |
| News | Publisher RSS/Atom feeds and Google News RSS |
| Summaries | Claude (Anthropic API) |
| Email | Resend |
| Schedule | Vercel Cron |

## Project structure

```
src/
  app/
    page.tsx                  Landing page and sign-up
    manage/[token]/           Private settings page
    brief/[token]/            Web version of a brief, with expandable in-depth stories
    api/subscribe/            Sign-up
    api/subscriber/[token]/   Change topics, pause, unsubscribe, send now
    api/cron/daily/           The daily job
  components/                 SignupFlow, TopicPicker, ManagePanel, StoryDetail
  lib/
    topics.ts                 Topics, their feeds and related suggestions
    feeds.ts                  Fetching and parsing news feeds and article pages
    summarize.ts              Claude summaries, in-depth versions and source citations
    email.ts                  Email templates and sending
    digest.ts                 The daily run
    time.ts                   7:00 AM Eastern calculations
prisma/schema.prisma          Subscriber, TopicBrief, DigestLog
tests/                        Unit tests
vercel.json                   Build command and cron schedule
```

To add or change a topic, edit `src/lib/topics.ts`.

## Running locally

Requires Node.js 20+ and a PostgreSQL database (`docker compose up -d` starts one).

```bash
npm install
cp .env.example .env      # then fill in the values
npm run db:deploy         # create the tables
npm run dev
```

Open http://localhost:3000.

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string |
| `RESEND_API_KEY` | Sends email. Without it, emails are logged to the console |
| `EMAIL_FROM` | Sender. Defaults to Resend's test sender, which only delivers to your own Resend account address |
| `ANTHROPIC_API_KEY` | Writes the summaries. Optional |
| `ANTHROPIC_MODEL` | Optional. Defaults to `claude-opus-5-5` |
| `APP_URL` | Public address, used for links in emails |
| `CRON_SECRET` | Protects the daily job endpoint |
| `ALLOWED_EMAILS` | Optional comma-separated list of addresses allowed to sign up |

### Scripts

| Script | Description |
|---|---|
| `npm run dev` | Development server |
| `npm run build` | Production build |
| `npm test` | Unit tests |
| `npm run typecheck` / `npm run lint` | Static checks |
| `npm run db:migrate` | Create a migration during development |
| `npm run db:deploy` | Apply migrations |
| `npm run digest:preview -- automotive crypto` | Build a brief from live news and write it to `brief-preview.html`. No database or email needed |
| `npm run digest:run` | Run the daily job once |

## Deploying

The app is set up for Vercel with a Postgres database from the Vercel Marketplace (Neon).

1. Import the repository into Vercel.
2. Add a Neon Postgres database to the project from the Storage tab. It sets `DATABASE_URL` and `DATABASE_URL_UNPOOLED`.
3. Add the environment variables from the table above: `RESEND_API_KEY`, `ANTHROPIC_API_KEY`, `CRON_SECRET` (any long random string), and `APP_URL` (the site's address).
4. Deploy. The build applies database migrations, and `vercel.json` registers the daily job.

On Vercel's free plan a cron job starts some time within its scheduled hour. That is why the job runs at 10:00 UTC and schedules the email for 7:00 AM Eastern rather than sending it directly.

To send from your own address and to other people, verify a domain in Resend and set `EMAIL_FROM`.
