# Activity Tracker (V1)

An internal productivity / activity-tracking app. **Resources** log their daily
work; **admins/managers** review the activity of their assigned resources through
dashboards, charts, and insights. Weekday email reminders nudge resources who
haven't logged yet.

Built with **Next.js (App Router) · Supabase (Postgres + Auth) · Tailwind +
shadcn-style UI · Recharts · Nodemailer (Gmail SMTP) · Vercel Cron**.

> **Status:** the codebase is complete and passes `tsc`, `lint`, and `build`.
> It ships ready to connect to *your* Supabase project and Gmail account — see
> **Setup** below. Live database/email behaviour is verified by you once your
> credentials are in place (nothing here can provision your Supabase or send real
> mail on its own).

---

## Requirements

- **Node.js 20+** (developed on Node 22) and npm 10+
- A **Supabase** project (free tier is fine)
- A **Gmail** account with 2-Step Verification + an **App Password** (for reminders)
- Optional: a **Vercel** account (for scheduled cron in production)

## Installation

```bash
npm install
```

## Environment setup

Copy the example file and fill it in:

```bash
cp .env.local.example .env.local
```

| Variable | Required | What it is |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | ✅ | Your Supabase project URL. Safe to expose. |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | ✅ | Supabase publishable key (`sb_publishable_…`; the legacy `anon` key also works). Safe to expose; RLS protects data. |
| `SUPABASE_SERVICE_ROLE_KEY` | ✅ (reminders) | **Server-only.** Bypasses RLS. Used *only* by the reminder cron, which has no user session and must read every resource's activity. **Never** prefix with `NEXT_PUBLIC_`. |
| `GMAIL_SMTP_HOST` | ✅ | `smtp.gmail.com` |
| `GMAIL_SMTP_PORT` | ✅ | `465` (implicit TLS) |
| `GMAIL_SMTP_USER` | ✅ | The Gmail address that sends reminders. |
| `GMAIL_SMTP_PASSWORD` | ✅ | A Google **App Password** (16 chars), *not* your normal password. |
| `GMAIL_FROM` | ✅ | From address (usually same as `GMAIL_SMTP_USER`). |
| `CRON_SECRET` | ✅ | A random secret you generate (below). Guards the reminder endpoint. |
| `REMINDER_TIME` | ✅ | Informational default `17:00`. The actual schedule lives in `vercel.json`. |
| `REMINDER_TIMEZONE` | ✅ | IANA timezone that anchors "today" / weekday checks. Default `Asia/Kolkata`. |
| `NEXT_PUBLIC_APP_URL` | ✅ | Base URL used in reminder email links, e.g. `http://localhost:3000`. |

Generate a cron secret:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

## Supabase setup

1. **Create a project** at [supabase.com](https://supabase.com). Copy the Project
   URL, the `anon` key, and the `service_role` key (Project Settings → API) into
   `.env.local`.
2. **Run the migrations.** In the Supabase Dashboard → SQL Editor, run the files
   in order:
   - `supabase/migrations/20260809000001_init.sql` (tables, indexes, triggers)
   - `supabase/migrations/20260809000002_rls.sql` (Row Level Security policies)
   - `supabase/migrations/20260809000003_admin_manage_team.sql` (lets an admin
     read the resource list for in-app team assignment)
   - `supabase/migrations/20260809000004_any_user_add_client.sql` (lets any
     signed-in user add a client)

   *(Or, with the Supabase CLI linked to your project: `supabase db push`.)*
3. **Seed development data** (optional but recommended): run `supabase/seed.sql`
   in the SQL Editor. It creates 2 admins, 5 resources, 8 clients, manager→resource
   assignments, and 50+ activities. **All seeded users share the password
   `Password123!`.**
   - Sign-in emails: `manager.a@example.com`, `manager.b@example.com`,
     `john@example.com`, `rahul@example.com`, `priya@example.com`,
     `david@example.com`, `sarah@example.com`.
   - Maya (manager.a) manages John, Rahul, Priya. Arun (manager.b) manages David, Sarah.
   - If the `auth.users` / `auth.identities` inserts error on your Supabase
     version, skip the seed and create accounts via the app's **Signup** page
     instead (new signups default to the `resource` role; promote one to `admin`
     by editing its row in the `profiles` table).
4. **Auth settings — turn OFF email confirmation (recommended).**
   Authentication → Providers → Email → **disable "Confirm email"**. New signups
   are then logged in immediately (no verification email), which the app already
   handles. Add `http://localhost:3000/**` to the allowed redirect URLs.

   > **About the "2 emails/hour" limit:** that cap applies only to Supabase's
   > built-in email service. Disabling confirmation removes it from the signup
   > path entirely. Password-reset still sends one email per request, so if you
   > hit the cap there, configure **custom SMTP** with the same Gmail App
   > Password you already have: Authentication → **Emails → SMTP Settings** →
   > host `smtp.gmail.com`, port `465`, your Gmail user + App Password, sender =
   > your Gmail address. That routes *all* Supabase auth emails through Gmail and
   > lifts the rate limit.

## Gmail setup

1. Enable **2-Step Verification** on the Google account.
2. Create an **App Password**: Google Account → Security → App passwords → generate
   one for "Mail". You get a 16-character password.
3. Put that in `GMAIL_SMTP_PASSWORD`, and the account address in
   `GMAIL_SMTP_USER` / `GMAIL_FROM`.

## Cron / reminders setup

**What it does:** on weekdays, it emails each active resource who has **not** logged
any activity for the current day (in `REMINDER_TIMEZONE`) — exactly once per day.

**Flow:** `Cron → POST/GET /api/reminders → verify CRON_SECRET → reminder-service →
Supabase (activity + dedupe checks) → Nodemailer → Gmail`.

- **Duplicate protection:** a `UNIQUE (user_id, reminder_date)` constraint on
  `reminder_logs`. The job claims the log row *before* sending, so a second cron
  run the same day cannot send a second email.
- **Resilience:** one user's email failure is recorded and the job continues.
- **Weekend:** the job no-ops on Sat/Sun (re-checked in the configured timezone).

**Production (Vercel):** `vercel.json` registers the cron. It runs at
`30 11 * * 1-5` **UTC**, which is **17:00 IST** — adjust the UTC time in
`vercel.json` if your `REMINDER_TIMEZONE` differs. Set all env vars (including
`CRON_SECRET`) in the Vercel project; Vercel Cron automatically sends
`Authorization: Bearer $CRON_SECRET`.

**Manually test it** (no waiting for the schedule):

```bash
# Dry run — reports who WOULD be emailed, sends nothing:
curl -X POST "http://localhost:3000/api/reminders?dryRun=1" \
  -H "Authorization: Bearer YOUR_CRON_SECRET"

# Real send (weekday). Add &force=1 to bypass the weekend guard when testing:
curl -X POST "http://localhost:3000/api/reminders?force=1" \
  -H "Authorization: Bearer YOUR_CRON_SECRET"
```

An invalid/missing secret returns `401`. Running twice the same day sends only one
email per user (subsequent users show as `alreadyReminded`).

## Development

```bash
npm run dev      # http://localhost:3000
```

Sign in with a seeded account (e.g. `john@example.com` / `Password123!` for a
resource view, or `manager.a@example.com` for the admin view).

## Quality checks

```bash
npm run lint         # ESLint
npx tsc --noEmit     # TypeScript
npm run build        # Production build
```

## Production / deployment

1. Push to a Git repo and import into Vercel.
2. Add every variable from `.env.local.example` to the Vercel project
   (set `NEXT_PUBLIC_APP_URL` to your deployed URL).
3. Deploy. `vercel.json` provisions the weekday cron automatically.

## Database (main tables)

| Table | Purpose |
| --- | --- |
| `profiles` | One row per auth user: `role` (`admin`/`resource`), name, active flag. |
| `clients` | Clients activities are logged against (admin-managed). |
| `activities` | The core data: user, client, date, hours, description. |
| `manager_resources` | Which resources belong to which manager. |
| `reminder_logs` | Reminder audit + the duplicate-send guard. |

## Roles

- **resource** — signs up, logs/edits/deletes their own activities, sees only their
  own dashboard, charts, and insights. Can **add a client** if one is missing
  (but cannot edit or deactivate clients).
- **admin** — reviews the resources assigned to them, switches between resources,
  fully manages clients (add/edit/deactivate), and assigns which resources they
  oversee via **Resources → Manage team**. Cannot open a resource outside their
  assigned list (enforced by RLS **and** a server-side check).

### Team setup (who is an admin, who they manage)

- **Make someone an admin** (role is set in the DB, not the UI):
  ```sql
  update profiles set role = 'admin' where email = 'someone@yourco.com';
  ```
- **Assign resources**: that admin can then do it in-app under **Resources →
  Manage team** (add/remove resources they oversee). New signups are `resource`
  by default.

## Architecture notes

- **Services** (`services/*`) hold data/business logic; **Server Actions**
  (`lib/actions/*`) mutate; **Server Components** read. UI never talks to Supabase
  directly for writes.
- **Authorization** is enforced in Postgres via **RLS** — the real boundary, not
  just frontend checks. The frontend `user_id` is never trusted; it always comes
  from the server session.
- **Dashboard figures** (KPIs, charts, insights) are all derived from the same
  fetched activity list, so they always agree with the table.

## Known limitations

- Live DB, real email delivery, and the deployed Vercel Cron schedule require your
  credentials/deployment — statically verified here, runtime-verified by you.
- Next.js 16 deprecates the `middleware.ts` convention in favour of `proxy.ts`.
  The current `middleware.ts` works and builds (you'll see a deprecation notice);
  migrating with `npx @next/codemod@canary middleware-to-proxy .` is a trivial
  future cleanup.
- The seed writes to `auth.users` directly for a ready-to-use demo; if your GoTrue
  schema differs, use the Signup page instead (see Supabase setup).
- No automated test suite in V1 — see the manual testing checklist in the project
  spec.

## Recommended V2 improvements

- Automated tests (unit for `dashboard-service`/reminder logic, e2e for auth/CRUD).
- Admin UI to change user roles and invite/create users (assignment is already
  in-app under Resources → Manage team; role changes are still a DB update).
- Configurable per-resource reminder times; in-app reminder history view.
- Server-side pagination for very large activity datasets.
- Migrate `middleware.ts` → `proxy.ts`; add a light/dark theme toggle.
