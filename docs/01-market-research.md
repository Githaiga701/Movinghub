# 01. Market and competitor research

## The problem in Nairobi

- **Moving is frequent and informal.** Most Nairobi households rent; moves cluster at **month end** (rent is due around the 1st to 5th). A large share of moves are booked by calling a number off a pickup truck, a roadside sign, a caretaker's referral or a Facebook/WhatsApp group.
- **Prices are opaque and negotiated.** Published guide prices from established firms (BestCare, Dec 2026 copy): 1BR KSh 13,000–15,000, 2BR 15,000–20,000, 3BR 16,000–25,000, 4BR+ from 25,000 with a site survey; Nairobi→Mombasa/Kisumu 1BR 27,000–34,000. Informal pickup ("Probox / pickup / canter") movers often charge **KSh 3,000–10,000** for a bedsitter or 1BR, with the price changing on the day.
- **Trust is the core pain.** Kenyan media and consumer guides repeatedly list: broken or missing items, movers hiking the price after loading, no-shows at month end, no insurance, and no recourse ([Kenyans.co.ke](https://www.kenyans.co.ke/news/56112-moving-houses-why-kenyans-face-difficult-experiences), [Capital FM](https://capitalfm.africa/seven-things-to-check-before-hiring-a-moving-company/)).
- **Supply side pain:** truck owners and small moving firms have idle days mid-month, rely on word of mouth, chase payment, and get haggled down.

**Our wedge:** one place to find **verified movers with real reviews**, get several offers quickly, and negotiate in writing before move day, then deal directly. (The founder decided against escrow; see 03.)

## Market sizing (order of magnitude, verify)

- Nairobi metro ≈ 5M+ people, ≈ 1.5M+ households, majority renters. If ~15–20% of renting households move per year, that is **~200k–300k household moves/year in Nairobi alone**, plus office moves, single-item deliveries (furniture bought on Marketplace/Jiji, Gikomba), and student moves.
- At an average job of KSh 10,000 that is a **KSh 2–3B/year** Nairobi GMV opportunity; at 12–15% take, KSh 250–450M revenue at full share. Realistic early target: 1–3% share.
- These figures are estimates from public population data, not a survey. Validating them is item 1 of the user research plan in 02.

## Competitors

### Kenya / East Africa

| Player | What it is | Relevance |
|---|---|---|
| **Traditional moving firms** (BestCare, Cube Movers, Touch Movers, Keja Move, Movers Kenya, Achi, etc.) | Single-company websites, quote by phone/form. [Keja Move](https://techmoran.com/2025/09/02/keja-move-takes-to-tech-to-introduce-a-new-era-of-moving-services-in-nairobi/) (2025) added AI instant quoting and online booking/tracking but only for its own crews. | Potential **supply partners**, not just competitors. Most will list on a marketplace that sends them jobs. |
| **Informal pickup/lorry owners** | WhatsApp/phone, roadside. | The bulk of supply. Our main onboarding target. |
| **Amitruck** | B2B truck-hailing marketplace for cargo (traders, FMCG); raised $4M (2022), expanding to Uganda/Tanzania. | Proves truck-owner onboarding works in Kenya. B2B cargo focus, not household moves. |
| **Lori Systems** | B2B freight / long-haul logistics. | Not consumer moving. |
| **Bolt Send / Little / Uber Connect** | Parcel delivery, mainly motorbikes and cars; Bolt Send passed 1M deliveries. | Cover small parcels, not furniture/house moves. Could add trucks later, which is the main competitive threat. |
| **KejaHunt "on-demand moving"** (2016) | Early attempt at on-demand moving in Nairobi. | Showed demand but did not become a category leader, a useful warning on supply quality. |
| **Jiji / Facebook Marketplace / WhatsApp groups** | Classifieds where movers advertise. | Where demand currently goes; also a channel for us. |

### Global reference models

| Player | Model | Lesson for us |
|---|---|---|
| **Lugg** (US) | On-demand, instant fixed price, 2 "Luggers" + vehicle, app-based. Platform sets the price. | Instant pricing works for **small moves / single items**. |
| **Dolly** (US, now Taskrabbit Delivery) | On-demand helpers + truck; folded into Taskrabbit. | Pure on-demand helper moves are hard to sustain alone; bundling helps. |
| **Moving.com / HireAHelper / Thumbtack / Bark** | **Lead-gen**: customer posts, multiple pros pay per lead or bid. | Closest to our model now. Pure pay-per-lead is resented by pros, so we use freemium plans + **pay per quote sent** with refunds for unviewed quotes (03). |
| **AnyVan / Shiply** (UK) | **Reverse auction**: transporters bid on listed jobs; platform takes a commission/deposit. | The bidding UX fits Kenya's negotiation culture; we keep the bids but not the payment handling. |
| **Lalamove / GoGoX** (Asia) | On-demand van/truck hailing by vehicle size, instant price. | Good model for the **"truck only" / single-item** product line. |

## Positioning

> "Find a verified mover in minutes. Compare offers, read real reviews, agree the price in writing."

Two products on one platform:
1. **Post a move** → movers send offers within a time window → chat and negotiate.
2. **Directory** → browse movers by area/vehicle/rating and message one directly.

## Key risks

1. **Supply quality**: one bad mover ruins the brand. Vet hard, start small.
2. **Disintermediation** is now expected after contact. The risk moves to *repeat* use: a customer who saved a mover's number won't come back for that mover. Value must come from **discovery for new moves, reviews, and verification**, and revenue must come from movers' need for **new** customers.
3. **Month-end capacity crunch**: demand spikes about 5× in the last and first days of the month. Use surge pricing or a "book early" discount.
4. **Weaker trust promise**: without held funds we cannot refund scams or damage. Verification, reviews and fast bans carry all of the trust (06).
5. **Monetisation is slower** than a commission model; movers must see clear value before paying (03).
6. **Ride-hailing incumbents adding trucks** (Bolt/Little). Our moat is vetting, crews, packing and trust, not just the vehicle.

## Sources (checked 11 Dec 2026)
- [BestCare: movers prices in Nairobi](https://bestcareservices.co.ke/movers-prices-in-nairobi-kenya)
- [Kenyans.co.ke: why Kenyans face difficult moving experiences](https://www.kenyans.co.ke/news/56112-moving-houses-why-kenyans-face-difficult-experiences)
- [Capital FM: seven things to check before hiring movers](https://capitalfm.africa/seven-things-to-check-before-hiring-a-moving-company/)
- [TechMoran: Keja Move adopts AI (Sept 2025)](https://techmoran.com/2025/09/02/keja-move-takes-to-tech-to-introduce-a-new-era-of-moving-services-in-nairobi/)
- [Disrupt Africa: KejaHunt on-demand moving (2016)](https://disrupt-africa.com/2016/08/kenyas-kejahunt-launches-on-demand-moving-service/)
- [TechCrunch: Amitruck raises $4M (2022)](https://techcrunch.com/2022/02/01/kenyan-tech-enabled-logistics-platform-amitruck-raises-4-million-embarks-on-uganda-tanzania-expansion)
- [Kenyans.co.ke: Bolt Send passes 1M deliveries](https://www.kenyans.co.ke/featured/127497-bolt-send-crosses-one-million-deliveries-less-year-after-launch)
- [Lugg vs Dolly (now Taskrabbit Delivery)](https://lugg.com/compare/lugg-vs-dolly)
- [M-Pesa B2C integration guide 2026](https://paybillke.com/guides/mpesa-b2c-integration-2026)
- [IntaSend wallet as a service](https://intasend.com/wallet-as-a-service/), [Paystack Kenya](https://paystack.com/blog/company-news/kenya), [Choosing between Paystack, IntaSend, Pesapal, Flutterwave](https://mctaba.com/learn/paystack/choosing-between-paystack-intasend-pesapal-and-flutterwave-in-kenya)
- [ODPC: data protection compliance](https://www.odpc.go.ke/data-protection-compliance/)
- [Expo: choosing a mobile stack](https://expo.dev/articles/choosing-a-mobile-stack)
