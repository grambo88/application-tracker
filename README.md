# Job Search Dashboard

A self-hosted dashboard for tracking job applications and progress in your job
search. Add applications manually, or connect your email inbox (via IMAP) so
the app automatically detects application confirmations, assessments,
interview invites, offers, and rejections — and keeps your tracker up to
date.

## Features

- **Overview dashboard** — total applications, active pipeline, interview &
  offer counts, response/interview rates, a funnel chart of the furthest
  stage each application reached, a status breakdown donut chart, and a
  recent activity feed.
- **Applications table** — search, filter by status, inline status editing,
  and a detail page per application with a full status timeline and linked
  emails.
- **Inbox sync** — connects to any IMAP mailbox (Gmail, Outlook, iCloud,
  Fastmail, etc.), fetches new messages, and classifies them as application
  confirmations, assessments, interview invites, offers, rejections, or
  recruiter outreach using keyword/pattern matching. Matching emails are
  linked to the right application (by company/role) and automatically move
  its status forward; ambiguous emails are queued in the **Inbox** page for
  you to triage manually.
- Works fully offline/manually if you don't want to connect an inbox — email
  sync is entirely optional.

## Tech stack

- [Next.js](https://nextjs.org/) (App Router, TypeScript) for the frontend
  and API routes
- [Prisma](https://www.prisma.io/) + SQLite for storage (zero external
  services required)
- [ImapFlow](https://imapflow.com/) + [mailparser](https://nodemailer.com/extras/mailparser/)
  for IMAP email fetching/parsing
- [Recharts](https://recharts.org/) for the funnel/donut charts
- [SWR](https://swr.vercel.app/) for client-side data fetching

## Getting started

```bash
npm install
cp .env.example .env
npm run db:migrate   # creates prisma/dev.db and applies the schema
npm run db:seed      # optional: populates demo applications/emails
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Without any further
configuration you can add and track applications manually — the "Inbox
not connected" banner just means automatic email detection is off.

## Connecting your email inbox

Inbox syncing is optional and off by default. To enable it, set the
following variables in `.env` (see `.env.example`):

```bash
EMAIL_HOST=imap.gmail.com
EMAIL_PORT=993
EMAIL_TLS=true
EMAIL_USER=you@gmail.com
EMAIL_PASSWORD=your-app-password
EMAIL_MAILBOX=INBOX
EMAIL_SYNC_LOOKBACK_DAYS=30
```

Then restart the dev server and click **Sync inbox** in the top bar (it also
polls its connection status automatically). Because most providers block
plain-password IMAP login, you'll usually need to generate an **app
password** rather than using your normal login password:

- **Gmail**: enable 2-Step Verification, then create an app password at
  [myaccount.google.com/apppasswords](https://myaccount.google.com/apppasswords).
  Use `imap.gmail.com` / port `993`. You may also need to enable IMAP access
  under Gmail settings → "Forwarding and POP/IMAP".
- **Outlook / Microsoft 365**: create an app password at
  [account.live.com/proofs/AppPassword](https://account.live.com/proofs/AppPassword)
  (requires 2-step verification enabled). Use `outlook.office365.com` / port
  `993`.
- **iCloud Mail**: generate an app-specific password at
  [appleid.apple.com](https://appleid.apple.com) → Sign-In and Security → App
  -Specific Passwords. Use `imap.mail.me.com` / port `993`.
- **Fastmail / other providers**: check their docs for "app password" or
  "IMAP access" — the host is usually `imap.<provider>.com` on port `993`.

Your credentials stay local to this app (stored in your own `.env` file /
deployment environment) and are only used to open a read-only IMAP session.

### How email classification works

Each new message is checked against a set of rules (`src/lib/classifier.ts`)
that look for common phrasing used by ATSs and recruiters — e.g. "thank you
for applying", "unfortunately... other candidates", "invite you to an
interview", "online assessment", "we're excited to extend an offer". The
sender/subject are also used to guess the company and role.

- If a confident match is found for an **existing** application (by company
  name, and role when available), that application's status is advanced and
  a timeline event is recorded automatically.
- If an **application confirmation** email doesn't match anything existing,
  a new application is created automatically with status "Applied".
- Everything else (recruiter outreach, low-confidence guesses, unmatched
  interview/rejection emails) is queued on the **Inbox** page so you can link
  it to the right application or ignore it with one click.

Sync is incremental — it only fetches messages received since the last
successful sync (with a small overlap window), plus a configurable lookback
window (`EMAIL_SYNC_LOOKBACK_DAYS`, default 30 days) for the very first
sync.

## Project structure

```
src/
  app/
    page.tsx                 Overview dashboard
    applications/            Applications table + detail pages
    inbox/                   Email triage page
    api/                     REST-style route handlers (applications, emails, sync, stats)
  components/                UI components (charts, tables, modals, nav)
  lib/
    classifier.ts            Email → classification + company/role extraction
    matching.ts               Fuzzy match an email to an existing application
    emailSync.ts              IMAP connection + sync orchestration
    prisma.ts                 Prisma client singleton (SQLite driver adapter)
    statusMeta.ts              Shared labels/colors for statuses & classifications
prisma/
  schema.prisma               Data model (Application, StatusEvent, EmailMessage, SyncState)
  seed.ts                      Demo data generator
```

## Available scripts

| Script              | Description                                      |
| -------------------- | ------------------------------------------------- |
| `npm run dev`        | Start the dev server                              |
| `npm run build`      | Production build                                  |
| `npm run start`      | Run the production build                          |
| `npm run lint`       | Lint the project                                  |
| `npm run db:migrate` | Apply Prisma migrations (creates `prisma/dev.db`) |
| `npm run db:seed`    | Populate demo applications/emails                 |
| `npm run db:studio`  | Open Prisma Studio to browse the database         |

## Data model

- **Application** — company, role, location, source, salary range, notes,
  current status, and timestamps.
- **StatusEvent** — an append-only history of status changes per
  application (manual or email-detected), which powers both the timeline on
  the detail page and the funnel chart on the overview page.
- **EmailMessage** — every synced email, its classification/confidence,
  the company/role guessed from it, and (if any) the application it's
  linked to.
- **SyncState** — bookkeeping for the last successful inbox sync.
