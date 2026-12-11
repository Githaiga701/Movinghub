# 11. Phased roadmap

Durations assume one developer working with AI build sessions. Targets, not promises.

## Phase 0: Validate (2 weeks, alongside Phase 1)
- Customer survey + 8 interviews; 10–15 mover interviews at truck stages, including **plan vs per-quote pricing** questions (02).
- Line up **30 movers** for the launch cohort.
- Register the company and a Safaricom paybill for mover billing; register with the ODPC; lawyer for terms (marketplace disclaimer: we connect, we don't guarantee or handle move payments).
- Domain, Google Business Profile.

## Phase 1: Web MVP (5–6 weeks; shorter than before, with no payments/escrow/tracking)
| Week | Milestone |
|---|---|
| 1 | Monorepo, CI, Supabase, Drizzle schema + seed, phone OTP, i18n, design tokens |
| 2 | `packages/core` with tests (price guide, request/quote/hire rules, credits, privacy rules); request form + instant range |
| 3 | Mover onboarding + docs; admin verification; public mover profiles + directory |
| 4 | Matching, feed, offers, quotes list; SMS notifications |
| 5 | Chat (Realtime), contact/address sharing, agreement summary, mark hired, reviews, reports + admin queue |
| 6 | Billing (Daraja STK: plans, credits, boosts) behind a feature flag; SEO area pages + calculator; e2e tests, security review, PWA, analytics |
**Exit:** 20 real requests from friends/family with real movers, then a soft launch.

## Phase 2: Android + growth (8 weeks after launch)
- Expo app (customer + mover modes), push for chat and new requests, camera-first photos. Play Store via EAS.
- WhatsApp notifications + "continue on WhatsApp" deep link.
- **Switch on mover billing** (month 2–3), based on interview results.
- Business plan team features; automated KYC; partner referrals (insurance, packing, cleaning).

## Phase 3: iOS + scale (from month 6)
- iOS from the same Expo codebase.
- Other cities (Mombasa, Nakuru, Kisumu, Eldoret), inter-city moves.
- Property-manager/agent partnerships; card billing for companies.

## Launch KPIs (8 weeks after launch)
| Metric | Target |
|---|---|
| Verified movers | 100 |
| Requests | 1,000 |
| Offers per request | ≥3 |
| Median time to first offer | <2 h |
| Contact-shared rate | ≥60% of requests |
| Marked hired | ≥40% of requests |
| Avg rating | ≥4.5 |
| Movers paying (after billing on) | ≥20% |
