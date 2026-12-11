# MovingHub: spec pack

A two-sided marketplace that connects people who need to move (homes, offices, single items) with verified movers. Launch market: **Nairobi, Kenya**. Build order: **web (PWA) → Android → iOS**, from one shared codebase.

**Model update (11 Dec 2026):** the founder decided there will be **no escrow**. The platform is a meeting and negotiation place; the deal is finished offline.

Prepared 11 Dec 2026. Prices and API facts were checked on the web on that date; re-verify anything money- or law-related before launch.

## Read in this order

| # | File | What it settles |
|---|------|-----------------|
| 0 | [BUILD_START.md](BUILD_START.md) | **Start here if you are the build session.** First tasks, definition of done. |
| 0 | [CLAUDE.md](CLAUDE.md) | Drop into the repo root. Rules for any agent working in the code. |
| 1 | [01-market-research.md](01-market-research.md) | Market, competitors, prices, the gap we fill |
| 2 | [02-personas-journeys.md](02-personas-journeys.md) | Who uses it, customer + mover journeys |
| 3 | [03-business-model.md](03-business-model.md) | Mover plans, credits, boosts, unit economics, price guide |
| 4 | [04-mvp-scope.md](04-mvp-scope.md) | What ships in v1 vs later |
| 5 | [05-matching-quoting-booking.md](05-matching-quoting-booking.md) | Discovery, matching, chat, negotiation, hire |
| 6 | [06-trust-safety.md](06-trust-safety.md) | Mover vetting, reviews, reports, enforcement |
| 7 | [07-payments.md](07-payments.md) | Platform billing only (mover plans/credits by M-Pesa) |
| 8 | [08-tech-stack-architecture.md](08-tech-stack-architecture.md) | Stack, repo layout, infra, why |
| 9 | [09-data-model.md](09-data-model.md) | Tables, enums, relations |
| 10 | [10-api-outline.md](10-api-outline.md) | Endpoints, webhooks, realtime |
| 11 | [11-roadmap.md](11-roadmap.md) | Phases, milestones, launch plan |
| 12 | [12-go-to-market.md](12-go-to-market.md) | Supply first, SEO, launch channels |
| 13 | [13-open-questions.md](13-open-questions.md) | Decisions still needed from the founder |

## The product in five lines

1. Customer describes the move (from/to, house size or item list, photos, date) and gets an **instant price range**.
2. The job goes to **verified movers nearby** who send **fixed quotes** within a time window.
3. Customer and movers **chat and negotiate in the app**; the customer shares their number or address only when they choose.
4. They **finish the arrangement offline** (price, payment, move day). MovingHub never handles payment for a move: no escrow, no deposit, no payouts.
5. Customer marks the mover as hired and both review each other. **Movers pay** MovingHub for plans, quote credits and boosts; customers use it free.
