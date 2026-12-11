# BUILD_START: brief for the build session

You are starting the MovingHub build. Specs are in this folder (`/mnt/project-files/movinghub/`). Read `README.md`, then `04`, `05`, `06`, `08`, `09`, `10` closely; skim the rest.

## The model in one sentence
Customers and movers **meet, message and negotiate on MovingHub, then finish the arrangement offline**. The platform never handles payment for a move: **no escrow, deposits or payouts**. Revenue comes from movers (subscriptions, per-quote credits, boosts), collected by M-Pesa STK to our own paybill.

## What you are building first
**Phase 1 web MVP** (11-roadmap): Next.js web app + PWA where Nairobi customers post a move (or browse the directory), get quotes from verified movers, chat and negotiate, share contacts, mark a mover hired and review; movers onboard, quote, chat and manage their plan/credits; ops verify movers and handle reports.

Build as a **pnpm + Turborepo monorepo** shaped for the Expo app in Phase 2 (08). Don't build Expo yet; keep shared logic in `packages/`.

## Setup steps (first session)
1. Ask the founder for (or, if they say so, create) a **private GitHub repo** (default `Githaiga701/movinghub`). Copy this spec pack into `docs/` and `CLAUDE.md` to the repo root.
2. Scaffold `apps/web` (Next.js App Router, TS strict, Tailwind, shadcn/ui) and `packages/{core,db,api,validators,billing,notifications,i18n,config}`.
3. Supabase local (CLI) with PostGIS; Drizzle schema from `09`; seed: Nairobi service areas, pricing rule v1, 10 demo movers with vehicles and reviews, 3 customers, 1 admin.
4. Phone OTP auth (log OTPs to the console locally).
5. `packages/core` first, with tests: `estimate()`, request/quote/hire state rules, quote allowance + credit debit/refund logic, Bayesian rating, location fuzzing, contact-visibility rules.
6. Vertical slices in the order of 11-roadmap.

## Accounts the founder must provide (use mocks until then)
Supabase, Vercel, Safaricom Daraja (paybill + STK credentials), Africa's Talking, Google Maps, Inngest, Sentry, PostHog, Resend. Never commit secrets; keep `.env.example` current.

## Definition of done for the MVP
- Playwright e2e: post request → 3 movers quote → customer chats, reveals a phone, accepts an agreement → marks hired → both review.
- Directory path e2e: search → profile → request a quote → chat.
- Movers never receive customer phone/exact address before the customer shares (tested at the API level).
- Free-tier quota, credit debit and automatic refund for unviewed quotes are tested; billing callbacks are idempotent (replay test).
- Reports → admin action → suspension hides the mover from the feed and directory.
- Lighthouse mobile ≥85 on landing, area pages and the request form; works on a 3G-throttled Android profile.
- English + Swahili on customer-facing key screens; area pages and profiles have correct JSON-LD.

## Decisions already made (don't relitigate without the founder)
No escrow or in-app move payments; meet + negotiate on site, finish offline; mover-paid revenue (freemium subscription + credits + boosts); bid-style quotes + directory; Next.js + Expo + Supabase + Drizzle + tRPC + Inngest; web first.

## Still open
`13-open-questions.md`; use the defaults there.
