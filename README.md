# Quix Lead Generator CRM

An internal, mobile-first CRM for Quix's lead generation → qualification →
sales handover → conversion workflow.

> **Scope note:** The original spec describes a very large enterprise system
> (40+ subsystems including webhooks, PWA offline sync, OCR, commission
> engines, full audit tooling, CSV/Excel import pipelines, etc.). This build
> delivers a genuinely working foundation — **Phases 1–3, plus the core of
> 5 and 6** from the spec's build order — with real auth, RBAC, database,
> and CRUD, so it runs and does real work today. The "What's not built yet"
> section below lists exactly what's left and where to hook it in.

---

## 1. What's actually built (and working)

- **Authentication** — email/password, hashed with bcrypt, signed JWT session
  cookie (httpOnly, secure in production).
- **RBAC** — 4 roles (Super Admin, Admin, Sales Manager, Lead Generator),
  enforced in `middleware.ts` (route-level) and in every API route
  (action-level, via `src/lib/rbac.ts`). Lead Generators cannot reach
  `/admin/*` or `/sales/*`, or call the users/analytics/settings APIs.
- **Database** — Prisma schema with all 22 models from the spec (User, Lead,
  FollowUp, Handover, SalesPipeline, Tag, Territory, AuditLog,
  WebhookSource, ImportJob, etc.), SQLite by default for zero-config local
  dev, Postgres-ready by changing one line.
- **Lead CRUD** — create (multi-step wizard), list (search + filter +
  pagination), detail, edit, status transitions.
- **Mobile-first UI** — bottom nav with a prominent centered "Add Lead"
  button, sticky top bar, card-based lead list (no tables on mobile),
  accordion-based lead detail, sticky quick-action bar (`tel:`, `wa.me`,
  `mailto:`).
- **Desktop UI** — sidebar nav, data table for leads.
- **Add Lead wizard** — 4 steps (Contact → Business → Services →
  Requirement), auto-saves a draft to `localStorage` on every keystroke so
  nothing is lost, "Use my location" via Geolocation API, voice-to-text
  notes via the Web Speech API where supported.
- **Duplicate detection** — checked against phone/email/business
  name/website before a lead is created; shows a confirmation screen
  instead of silently blocking.
- **Automatic lead scoring (0–100)** — recomputed on status/follow-up
  changes, separate from the manual Hot/Warm/Cold priority.
- **Follow-up system** — Today / Overdue / Upcoming / Completed views, Mark
  Done, Snooze 1 Hour, notes, method (Call/WhatsApp/Instagram/Email/
  LinkedIn/Meeting).
- **Sales handover flow** — Lead Generator requests handover once a lead is
  Qualified → Sales Manager accepts/rejects/requests more info → accepted
  leads land on the Sales Pipeline board.
- **Sales pipeline** — stage, deal value, expected closing date, Won/Lost.
- **Dashboard** — real KPI counts, lead funnel, today's/overdue/upcoming
  follow-ups, leads by service, recent leads — all from live queries, no
  static/fake data.
- **Analytics (Admin)** — total/converted/lost/conversion rate, leads by
  Lead Generator, leads by source.
- **User management (Admin)** — list users, create new users with a role.
- **Territories & services catalog** — seeded and viewable in Settings.
- **Audit log** — login/logout and user-creation events, visible only to
  Admin/Super Admin.
- **Activity timeline & notes** — per-lead, real DB-backed.
- **Accessibility basics** — 44×44px touch targets, `aria-label`s on icon
  buttons, status/priority always shown with icon + text (never color
  alone), visible focus states via Tailwind's default ring behavior.
- **Validation** — Zod schemas on every mutating API route; nothing trusts
  client-side checks alone.
- **Tests** — Vitest unit tests for lead scoring and RBAC/validation logic
  (20 tests, all passing).

## 2. What's not built yet (clearly scoped roadmap)

These are stubbed at the data-model level (the Prisma models exist) but
have no UI/API yet. Building each is now a contained, well-defined task
against a real schema instead of a blank slate:

| Feature (spec section) | Status |
|---|---|
| Bulk actions (§16) | Model supports soft-delete (`isDeleted`); no bulk-select UI yet |
| CSV/Excel import + column mapping (§17) | `ImportJob` model exists; no upload/parsing endpoint yet |
| Lead tagging UI (§19) | `Tag`/`LeadTag` models exist; no tag manager UI yet |
| Stale lead detection UI (§21) | `isStale()` helper exists in `src/lib/scoring.ts`; not yet surfaced on the dashboard |
| Lead reassignment UI (§23) | `ownerId` supports reassignment; no admin UI yet |
| Commission data hooks (§25) | Deliberately deferred per spec — data model ready via `dealValue`/`closingDate` |
| Webhook ingestion endpoint (§27) | `WebhookSource` model exists; no `/api/webhooks/leads` endpoint yet |
| Offline PWA sync (§29) | Draft auto-save exists for the lead wizard only; no service worker / full offline queue |
| CSV/Excel export (§26) | Not yet implemented |
| Notifications UI | `Notification` rows are created (e.g. on handover) but there's no notification bell dropdown yet |
| E2E test suite (§36) | Only unit tests are included; Playwright/Cypress E2E flow is not set up |

## Website leads and payments (QYRIXX website → CRM)

Everything people submit on the QYRIXX website (project enquiries, call bookings, domain and
support requests, chat questions, studio publish requests) and every online payment (50% project
advance, Logo, Brand kit) is saved here as a lead with source **Website**.

- Endpoint: `POST /api/inbound/website` (`src/app/api/inbound/website/route.ts`), protected by the
  `x-qyrixx-key` header.
- An existing lead is matched by payment-link reference, then phone, then email; new submissions
  add a note to it instead of creating a duplicate.
- Payments are stored in the `Payment` table and shown in the **Payments** section of the lead page.
  A paid 50% advance marks the lead **Converted** and sets the deal value to twice the advance.
- Admins and the lead owner get a notification for each submission.
- On a lead page, **Copy payment link** makes a `…/pay?total=…&ref=<lead id>` link for the customer;
  their payment comes back to that same lead.

Setup:
1. Run `npx prisma db push` once against the production database (adds the `Payment` table).
2. CRM environment variables: `INBOUND_SECRET` (a long random string),
   optional `INBOUND_OWNER_EMAIL` (who owns website leads; default: first Super Admin),
   optional `NEXT_PUBLIC_SITE_URL` (default `https://qyrixx.vercel.app`).
3. Website environment variables: `CRM_URL` (this CRM's address) and `CRM_INBOUND_KEY`
   (same value as `INBOUND_SECRET`).

## 3. Tech stack

- **Frontend:** Next.js 14 (App Router), TypeScript, Tailwind CSS
- **Backend:** Next.js Route Handlers (`src/app/api/**`)
- **Database:** SQLite (dev default) / PostgreSQL (production-ready, one-line swap)
- **ORM:** Prisma
- **Auth:** Custom JWT session (jose) + bcrypt password hashing — no
  external auth provider required
- **Validation:** Zod
- **Icons:** Lucide
- **Testing:** Vitest

## 4. Project structure

```
quix-crm/
├── prisma/
│   ├── schema.prisma        # 22 models, enums for status/priority/roles
│   └── seed.ts               # demo users, territories, services, sample leads
├── src/
│   ├── app/
│   │   ├── (dashboard)/       # authenticated routes (sidebar + bottom nav layout)
│   │   │   ├── dashboard/
│   │   │   ├── leads/
│   │   │   │   ├── page.tsx         # list (cards on mobile, table on desktop)
│   │   │   │   ├── new/page.tsx     # 4-step wizard
│   │   │   │   └── [id]/page.tsx    # detail, accordions, quick actions
│   │   │   ├── follow-ups/
│   │   │   ├── sales/pipeline/      # Sales Manager only
│   │   │   ├── admin/{analytics,users,settings}/  # Admin/Super Admin only
│   │   │   └── profile/
│   │   ├── api/                # all backend logic — every route re-checks RBAC
│   │   ├── login/
│   │   └── layout.tsx
│   ├── components/            # Sidebar, BottomNav, TopBar, LeadCard, badges…
│   ├── lib/                   # prisma client, auth, rbac, validation, scoring, duplicates
│   └── types/
├── tests/                     # Vitest unit tests
├── middleware.ts              # route-level RBAC + auth guard
├── .env.example
└── package.json
```

## 5. Installation

```bash
git clone <this-repo> quix-crm   # or unzip the provided archive
cd quix-crm
npm install
cp .env.example .env
```

Generate a real `AUTH_SECRET` and put it in `.env`:

```bash
openssl rand -base64 32
```

## 6. Database setup

Default is SQLite — nothing to install.

```bash
npx prisma generate
npx prisma db push       # creates dev.db and all tables
npm run db:seed          # demo users + sample data
```

### Switching to PostgreSQL for production

1. In `prisma/schema.prisma`, change:
   ```prisma
   datasource db {
     provider = "postgresql"   // was "sqlite"
     url      = env("DATABASE_URL")
   }
   ```
2. Set `DATABASE_URL` in `.env` to your Postgres connection string.
3. Run `npx prisma migrate dev --name init` instead of `db push` going forward.

## 7. Development

```bash
npm run dev
```

Visit `http://localhost:3000`. You'll be redirected to `/login`.

## 8. Demo credentials

Password for **all** demo accounts: `Quix@2026`

| Role | Email |
|---|---|
| Super Admin | superadmin@quix.dev |
| Admin | admin@quix.dev |
| Sales Manager | sales@quix.dev |
| Lead Generator | leadgen@quix.dev |

## 9. Testing

```bash
npm test
```

Runs the Vitest suite covering lead scoring math and RBAC/validation rules.

Manual E2E walkthrough (until an automated E2E suite is added):

1. Log in as `leadgen@quix.dev`.
2. Add Lead → fill the 4-step wizard → Create Lead.
3. Open the lead → schedule a Follow-up.
4. Change status to **Qualified** → **Request Sales Handover**.
5. Log out, log in as `sales@quix.dev`.
6. Open the lead → it now appears with status **Handover Requested**.
7. From the lead detail page's status dropdown (or a future dedicated
   handover inbox), an Admin/Sales Manager can call the handover decision
   API to accept it — this moves the lead onto `/sales/pipeline`.

## 10. Production build

```bash
npm run build
npm start
```

## 11. Deployment

- **Vercel:** connect the repo, set `DATABASE_URL` (Postgres) and
  `AUTH_SECRET` as environment variables, deploy. Run
  `npx prisma migrate deploy` as part of your build or a release step.
- **Any Node host:** `npm run build && npm start`, with the same two env
  vars set and a reachable Postgres instance.
- Always set `AUTH_SECRET` to a strong, unique value in production —
  never reuse the development value.

## 12. Security notes

- Passwords are hashed with bcrypt (cost factor 10) — never stored in
  plaintext.
- Session is a signed, httpOnly JWT cookie — not readable by client JS.
- Every API route re-validates the user's role server-side; the UI hiding
  a button is a convenience, not the security boundary.
- `.env` is git-ignored; only `.env.example` (with placeholder values) is
  committed.
#   q u i x c r m 
 
 