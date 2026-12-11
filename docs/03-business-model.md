# 03. Business model and pricing

## The model (updated 11 Dec 2026)
**MovingHub does not touch the money for a move.** Customers and movers find each other on the site, message and negotiate in the app, and then **finish the arrangement offline** (price, payment, day-of logistics) between themselves. No escrow, no deposit, no payouts.

So revenue cannot come from a commission on the move. It comes from **movers paying for access to customers and visibility**, while customers stay free.

## Revenue streams

| Stream | MVP? | Detail |
|---|---|---|
| **Mover subscription (freemium)** | Yes | **Free:** profile listed, up to **3 quotes/month**. **Pro: KSh 1,500/month** (or 15,000/year): unlimited quotes, "Pro" badge, first in the job-feed notifications. **Business: KSh 4,000/month**: several vehicles and team members, priority ranking, response analytics. |
| **Quote credits (pay-per-lead, top-up)** | Yes | For free-tier movers who exceed 3/month: **KSh 100–300 per quote sent**, priced by job size (bedsitter 100, 1–2BR 200, 3BR+/office 300). Bought in bundles by M-Pesa. Unused credits never expire. |
| **Featured listings / boosts** | Yes | Top placement in an area's directory page and search for 7 days: **KSh 500/area/week**. Clearly labelled "Sponsored". |
| **Verification fee** | Optional | One-off **KSh 500** to cover the KYC/document check cost; waived for launch cohort. Decide in 13. |
| **Partner referrals** | Phase 2 | Referral fees from insurers (goods-in-transit), packing-material sellers, cleaners, storage. |
| **B2B / property managers** | Phase 3 | Listing bundles for agents who refer tenants; API for relocation agents. |

### Why charge per quote sent, not per lead viewed
Pay-per-lead (charging when a mover merely *sees* or *unlocks* a request) is the model customers and pros most often resent on Bark/Thumbtack-style sites: movers pay for dead leads and customers get spammed. Charging per **quote sent**, capping quotes at 5 per request, and **refunding the credit** when the customer never opens the quote within the window keeps it fair. The free tier means a new mover can try the platform without paying anything.

Still, the earlier research holds: small Kenyan movers are wary of prepaying. Expect **slow early monetisation**. Plan to run **free for the first 2–3 months** to build supply and reviews, then switch on paid tiers.

## Customer side
Free. No booking fee (the platform provides no money protection to charge for).

## Unit economics (illustrative, month 6)

| Item | Value |
|---|---|
| Active movers | 150 |
| Paying Pro (25%) × KSh 1,500 | KSh 56,250 |
| Business (5%) × KSh 4,000 | KSh 30,000 |
| Credits (free tier, avg KSh 300/mover/month × 100) | KSh 30,000 |
| Boosts (20/week × KSh 500 × 4) | KSh 40,000 |
| **Monthly revenue** | **~KSh 156,000** |
| Costs: hosting ~KSh 13,000, SMS ~KSh 15,000, Maps, M-Pesa collection fees | ~KSh 35,000 |

This is far less revenue per job than a commission model would earn, and the trade-off is conscious: simplicity and no payments regulation, in exchange for lower take. Revenue grows with **mover count and competition per area**, not with completed moves. The main lever is therefore **demand volume** (more requests → movers see value → they pay).

## Instant price guide (kept, now informational)
Customers still see a typical price range before posting, and movers see it to anchor their offers. It helps negotiation and stops lowball/rip-off quotes. Formula and starting values:

```
estimate = base[house_size]
         + distance_km * per_km[vehicle_class]
         + floors_without_lift * per_floor[house_size]
         + sum(addons)
         × month_end_multiplier (1.0–1.3, days 28–5)
range = [estimate × 0.85, estimate × 1.25]
```

| House size | Typical vehicle | Crew | Base KSh | Per km | Per floor (no lift) |
|---|---|---|---|---|---|
| Single items | Pickup (1 t) | 1–2 | 1,500 | 60 | 200 |
| Bedsitter / studio | Pickup / 3 t | 2 | 4,000 | 80 | 300 |
| 1BR | 3 t canter | 3 | 7,500 | 100 | 500 |
| 2BR | 3–5 t | 4 | 12,000 | 120 | 700 |
| 3BR | 7 t | 5 | 18,000 | 150 | 1,000 |
| 4BR+ | 7–10 t | 6+ | 25,000 | 180 | 1,200 (survey) |

Add-ons: packing 1BR 2,500 / 2BR 4,000 / 3BR 6,000; cleaning from 2,000; TV mount 1,000; DSTV reinstall 1,500. Stored in a versioned `pricing_rules` table. Calibrate it from the "agreed price" that customers optionally report when marking a mover as hired (see 05).

## Plan pricing is a hypothesis
Test it in the mover interviews (02): "Would you pay KSh 1,500/month for unlimited quotes?" vs "KSh 200 per quote?" Adjust before switching on billing.
