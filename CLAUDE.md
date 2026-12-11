# CLAUDE.md: MovingHub

Two-sided marketplace: customers who need to move meet verified movers, message and negotiate on the site, then finish the arrangement **offline**. **The platform never handles payment for a move** (no escrow/deposits/payouts). Revenue = mover subscriptions, per-quote credits and boosts, paid by M-Pesa STK. Specs in `docs/` (start with `docs/README.md`).

## Stack
pnpm + Turborepo · Next.js App Router (`apps/web`) · Expo (`apps/mobile`, phase 2) · TypeScript strict · Tailwind + shadcn/ui · tRPC + Zod · Drizzle + Supabase Postgres/PostGIS · Supabase Auth (phone OTP), Storage, Realtime (chat) · Inngest · Daraja STK via `packages/billing` · Africa's Talking SMS · Google Maps · Sentry · PostHog · Vitest + Playwright.

## Commands
- `pnpm dev` · `pnpm --filter web dev`
- `pnpm test` · `pnpm --filter @movinghub/core test`
- `pnpm typecheck` · `pnpm lint`
- `pnpm db:generate` / `pnpm db:migrate` / `pnpm db:seed`
- `supabase start`

## Rules
- **Domain logic lives in `packages/core`**, pure and unit-tested. Procedures: authorize → load → call core → persist in one transaction → emit Inngest events.
- **Privacy is the product's core rule:** movers never get a customer's phone or exact address unless that customer shared it in that conversation. Enforce this in the API layer and test it.
- **Never add escrow, deposits or payout features**: the founder decided against them. Platform money = mover billing only.
- **Billing**: integer cents, `KES`; mark paid only from a verified callback/status query; idempotent webhooks; credits are an append-only `credit_ledger` (balance = sum).
- Authorization (role + ownership) in every procedure. Admin access to conversations only for reported ones, and it is logged.
- Phones E.164 (`+254…`); store UTC, show `Africa/Nairobi`.
- i18n: no hard-coded user-facing strings; add `en` and `sw` keys in `packages/i18n`.
- Low bandwidth: compress images before upload, paginate, keep customer pages light; SSR + JSON-LD on public pages.
- Secrets only in env; update `.env.example`. Migrations via drizzle-kit; never edit an applied one.
- Small, complete changes with tests for new logic; update `docs/` when a decision changes.
