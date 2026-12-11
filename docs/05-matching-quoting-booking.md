# 05. Discovery, matching, messaging and negotiation

The platform's job ends when a customer and a mover **agree to work together**. From there they arrange price, payment and logistics offline. Everything in this flow serves one aim: get a customer talking to 2–5 good, relevant movers fast, and capture enough signal (hired / not hired, reviews) to keep the directory honest.

## Two ways to connect
1. **Post a move request** (main path): customer describes the move → matched movers send quotes (opening offers) → chat and negotiate → customer marks one as hired.
2. **Browse the directory**: customer searches movers by area, vehicle and rating → views a profile → "Message" or "Request a quote" (creates a request addressed to that mover).

## Matching rules (MVP)
When a request is posted, notify movers where:
1. status = `approved` and not suspended;
2. a service area covers the pickup location (sub-county list for MVP);
3. they have a suitable vehicle class for the house size;
4. ranked by plan (Business/Pro first in notification order, not exclusively), Bayesian rating, response rate, distance. Notify the **top 10** immediately and everyone matching after 30 minutes if fewer than 3 quotes.

Cap **5 quotes per request**. Hide the request from the feed once full.

## Quote window
≥3 days away: open 24 h · <3 days: 4 h · same-day: 1 h, only to `accepts_same_day` movers. With 0 quotes when the window closes: SMS the customer with the price guide and an option to extend or browse the directory.

## Quote (opening offer)
`price` (KSh, indicative), `vehicle_id`, `crew_size`, `includes`, `notes`, `valid_until`. Clearly labelled "Offer: final price agreed with the mover". Quotes can be revised in chat (a revised offer is a new `quote_revision`, so both see the history).

## Messaging and contact reveal
- Each quote opens a **conversation** (customer ↔ mover) inside the app. Text, photos, and voice notes later.
- **Phone numbers are hidden until the customer chooses to share them** ("Share my number" / "Call this mover"). This protects customers from spam and gives the platform a record of the request→contact funnel. After reveal they can continue on phone/WhatsApp; that is expected and fine.
- Exact address and house number stay hidden from movers until the customer shares them in chat.
- Abuse controls: rate limit messages, block/report button, auto-flag phone numbers or links sent *by movers* before the customer reveals contact (nudge, not block).

## Request lifecycle

```
REQUEST: draft → open → (quotes arrive) → hired | closed_no_hire | expired | cancelled
QUOTE:   sent → viewed → shortlisted → hired | declined | withdrawn | expired
```

- **Mark as hired** (customer): picks the mover they agreed with, optionally enters the agreed price and move date. This closes the request, notifies the other movers ("customer chose another mover") and schedules the review prompt.
- The mover can also tap **"Customer hired me"**; if the customer doesn't confirm within 48 h, ops sees it but the hire still counts as unconfirmed.
- No in-app job execution, codes, tracking or payment states. Those happen offline.

## After the move
- 1 day after the agreed move date: SMS + in-app "How did the move go?" → review prompt (both directions).
- If no hire was marked 7 days after the window: "Did you find a mover?" with the list of movers they chatted with, so they can mark one and review.

## Notifications (SMS + in-app + email)
| Event | Customer | Mover |
|---|---|---|
| New matching request | — | SMS + in-app |
| New quote / message | SMS (first, then batched) + in-app | in-app (+ SMS if unread 30 min) |
| Contact shared | — | SMS |
| Hired / not chosen | — | SMS |
| Review prompt | SMS | SMS |
| Credits low / plan renewal | — | SMS |
