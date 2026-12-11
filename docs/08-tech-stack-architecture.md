# 08. Tech stack and architecture

## Constraints that drive the choice
- Web first, then Android, then iOS: **one language, shared logic** across all three.
- Small team (likely one founder + AI sessions): managed services, little ops.
- Kenyan users: low-end Android, patchy data, SMS still matters, M-Pesa everywhere.
- SEO matters for demand (people google "movers in Nairobi"): web must be server-rendered.

## Recommended stack

| Layer | Choice | Why |
|---|---|---|
| Language | **TypeScript** everywhere | One language for web, mobile, backend |
| Monorepo | **pnpm + Turborepo** | Shared packages, cached builds |
| Web app | **Next.js (App Router)** + Tailwind CSS + shadcn/ui | SSR/SEO for landing + city pages, PWA for the app part, hosts the API |
| Mobile apps | **Expo (React Native) + Expo Router + NativeWind** | Android then iOS from one codebase, EAS Build/Submit, OTA updates, push notifications for chat |
| API | **tRPC** inside Next.js (typed client used by web and Expo) + plain REST route handlers for webhooks | End-to-end types with no codegen; webhooks stay standard |
| Validation | **Zod** schemas in a shared package | Same rules on client and server |
| Database | **PostgreSQL via Supabase** + **PostGIS** | Relational data (requests, chat, billing), geo queries for matching |
| ORM / migrations | **Drizzle ORM** + drizzle-kit | SQL-close, typed, light |
| Auth | **Supabase Auth, phone OTP**, SMS sent through a custom SMS hook to Africa's Talking | Phone-first users; local SMS delivery and price |
| File storage | **Supabase Storage** (private buckets, signed URLs) | Mover documents and job photos |
| Realtime | Supabase Realtime for **chat** (core feature) | No extra infra |
| Background jobs | **Inngest** (durable steps, delays, retries) | Quote window expiry, review prompts, subscription renewals, credit refunds |
| Billing (platform revenue only) | `BillingProvider` interface → **Daraja STK** to our own paybill, mock for dev | See 07; no move payments |
| SMS | **Africa's Talking** (SMS; WhatsApp in phase 2 via the Meta Cloud API) | Kenyan coverage and pricing |
| Maps | **Google Maps Platform**: Places Autocomplete (restricted to KE), Geocoding, Routes/Distance | Best Kenyan coverage; add a landmark text field because addresses are informal |
| Email | Resend | Receipts, admin |
| Hosting | **Vercel** (web/API) + **Supabase** (DB/auth/storage) + **EAS** (mobile builds) | Managed, cheap at start |
| Monitoring | Sentry (web + mobile), PostHog (product analytics + feature flags) | |
| i18n | `next-intl` (web), `i18next` (mobile) with shared message JSON in `packages/i18n` | English + Swahili |
| Testing | Vitest (unit), Playwright (web e2e), Maestro (mobile e2e, phase 2) | |
| CI | GitHub Actions: typecheck, lint, test, drizzle migration check; Vercel previews | |

### Alternatives considered
- **Flutter**: great mobile, but weaker SEO/SSR web and a second language for the backend. Rejected because web comes first and must rank on Google.
- **Expo for web too (one UI codebase)**: tempting, but Expo web's SEO and SSR are weaker than Next.js. Share **logic, types, API client and design tokens**, not screens. Revisit Solito/Tamagui only if duplicated UI becomes painful.
- **Separate NestJS backend**: more structure, but more ops. Next.js route handlers + tRPC are enough until about 10k requests/month; the domain code lives in `packages/core` so it can move to a standalone service later without a rewrite.
- **Firebase**: weaker for relational money data and SQL reporting.

## Repository layout

```
movinghub/
├─ apps/
│  ├─ web/                 # Next.js: marketing pages, customer app, mover app, admin (/admin), API (/api)
│  │  ├─ app/(marketing)/  # SSR landing, /movers-in/[area] SEO pages, pricing, how it works
│  │  ├─ app/(customer)/   # request, quotes, chat, hires, directory
│  │  ├─ app/(mover)/      # onboarding, feed, inbox, profile, billing
│  │  ├─ app/admin/        # ops console
│  │  ├─ app/api/trpc/     # tRPC handler
│  │  └─ app/api/webhooks/ # billing (Daraja), sms delivery reports, inngest
│  └─ mobile/              # Expo app (phase 2): customer + mover modes in one app
├─ packages/
│  ├─ core/                # domain logic: price guide, request/quote/hire rules, matching, credits, privacy rules (pure TS, fully unit-tested)
│  ├─ db/                  # Drizzle schema, migrations, seed
│  ├─ api/                 # tRPC routers (imports core + db), exported AppRouter type
│  ├─ validators/          # Zod schemas shared by forms and API
│  ├─ billing/             # BillingProvider interface, daraja + mock adapters, credit ledger helpers
│  ├─ notifications/       # SMS/email/push senders + templates (en/sw)
│  ├─ i18n/                # message catalogs
│  └─ config/              # eslint, tsconfig, tailwind preset, design tokens
├─ docs/                   # copy of this spec pack
└─ turbo.json, pnpm-workspace.yaml, CLAUDE.md
```

## Architecture

```
 Browser / PWA ─┐                         ┌─ Supabase Postgres (+PostGIS)
 Expo app ──────┼─ tRPC/HTTPS ─▶ Next.js ─┼─ Supabase Storage (docs, photos)
 Admin ─────────┘   (Vercel)    │  API    ├─ Supabase Auth (phone OTP → Africa's Talking)
                                │         ├─ Inngest (jobs, timers, retries)
 Daraja (billing) ─ webhooks ───┤         ├─ Daraja STK (mover plans/credits only)
 Africa's Talking ─ DLR ────────┘         ├─ Google Maps APIs
                                          └─ Sentry / PostHog
```

### Key design rules
- **Domain logic in `packages/core`, pure and tested.** Request/quote/hire rules, credit allowance and contact-visibility checks are pure functions. API routes only load, call core, persist in one DB transaction, and emit jobs.
- **Server is the source of truth** for state, credits and who can see contact details. Clients send intents.
- **Row Level Security on** for any table a client could reach through Supabase directly; the main data path goes through tRPC with the service role and explicit authorization checks in each procedure (`ctx.user.role`, ownership).
- **Billing**: integer minor units, append-only credit ledger, idempotent webhooks (07). No move payments, ever.
- **Every request lifecycle step → `request_events` row** (funnel analytics: posted → quoted → contact shared → hired).
- **Low-bandwidth:** compress images client-side before upload (max 1600 px, WebP), paginate everything, keep the JS budget small on customer pages, and queue unsent chat messages when offline.
- **Location privacy:** movers see a pickup point fuzzed to ~500 m and the area name until the customer shares the address.

## Environments
`local` (Supabase CLI + mock billing + SMS to console) → `preview` (Vercel previews + Supabase branch + Daraja sandbox) → `production`.

## Rough running cost at launch (per month, verify)
Vercel Pro ~$20, Supabase Pro ~$25, Inngest free tier, Sentry/PostHog free tiers, Google Maps within free credit at low volume, SMS about KSh 0.5–1 per message, M-Pesa fees on mover billing only. **Under ~$100/month + usage.**
