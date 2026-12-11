# 04. MVP scope

**Model:** customers and movers meet, message and negotiate on MovingHub, then finish the arrangement offline. No payments for moves go through the platform.

**MVP goal (8 weeks after launch):** 1,000 move requests, ≥3 quotes per request, ≥40% of requests marked hired, 100 verified movers, ≥20% of movers on a paid plan or buying credits once billing is switched on.

**Surface:** responsive web app + installable PWA for customers, movers and admins. Native Android, then iOS, come later (11-roadmap).

## In the MVP

**Customer**
- Move request form: addresses (Google Places + pin + landmark), floor/lift, house size, items checklist, photos, date + time window, add-ons wanted, notes.
- Instant price range (price guide) before posting.
- Phone + SMS OTP sign-in.
- Quotes list with mover cards (rating, verified hires, badges, response time, truck photo); shortlist/decline.
- **Chat** with each mover; share phone / address when *they* choose; reveal the mover's phone; propose/accept an agreement summary.
- **Directory**: browse/search movers by area, vehicle, rating; public mover profiles; "Request a quote" from a profile.
- Mark as hired (optional agreed price) / close without hiring.
- Review the mover; report a mover; block.
- Safety tips shown at contact reveal.
- SMS + in-app notifications; English + Swahili for key screens.

**Mover**
- Application + documents, vehicles, service areas.
- Job feed (fuzzed location, no customer PII), quote / revise / withdraw.
- Chat inbox; "Customer hired me".
- Public profile page (slug URL they can share on WhatsApp).
- Stats: profile views, quotes, chats, hires, response time.
- Billing: plan, credits, boosts by M-Pesa STK (built in MVP, **switched off by a flag** for the first 2–3 months).

**Admin**
- Verification queue, document viewer, approve/reject/suspend/ban, blocklist.
- Reports queue with access to the reported conversation (logged).
- Requests/quotes/hires browser; review moderation.
- Billing transactions, manual refund, grant credits.
- Pricing rules editor; service areas.
- Metrics: requests, quotes/request, time to first quote, contact-reveal rate, hire rate, active/paying movers, revenue.

**SEO pages**: `/movers-in/[area]`, moving cost calculator, mover profiles (indexable), guides.

## Later
1. Android app (Expo): push, faster chat, camera. **Phase 2**
2. WhatsApp notifications and a "continue on WhatsApp" deep link. **Phase 2**
3. Company/team accounts (Business plan features beyond listing). **Phase 2**
4. Automated KYC. **Phase 2**
5. Partner referrals (insurance, packing, cleaning). **Phase 2**
6. iOS app. **Phase 3**
7. Other cities. **Phase 3**

## Explicitly out of scope
Escrow, deposits, in-app payment for moves, payouts to movers, damage guarantees, live tracking and handover codes (all removed with the no-escrow decision). Long-haul freight, international moves.
