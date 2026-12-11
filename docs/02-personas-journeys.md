# 02. Personas and journeys

These personas are hypotheses built from desk research, not interviews. Validate them with the research plan at the bottom before over-investing in any one.

## Customers

### C1. Wanjiku, 26, young professional (primary)
- Moving bedsitter → 1BR, Kasarani → Kilimani, end of month. Budget KSh 5,000–10,000.
- Phone-first (Android, mid-range, sometimes low data). Pays everything by M-Pesa.
- Fears: price hike on the day, broken TV/fridge, no-show. Wants: a fair price range, several offers fast, someone vetted with real reviews.

### C2. The Otieno family, 3BR, Syokimau → Ruaka
- Budget KSh 20,000–40,000. Needs packing, crew of 4+, 7-tonne lorry, maybe two trips. Books 1–2 weeks ahead.
- Wants: a survey or video walkthrough, insurance, a team lead they can call.

### C3. Student / single-item buyer
- Bought a sofa on Jiji or a fridge at a shop, or is moving out of a hostel. Budget KSh 1,500–4,000. Wants a pickup truck *today*. → Quick moves (phase 2).

### C4. Small office / SME admin (later)
- Office relocation on a weekend; needs an invoice with KRA eTIMS details and pays by bank or paybill.

### C5. Diaspora / relocating expat (later)
- Books for parents or before arriving; pays by card. Higher willingness to pay for packing and insurance.

## Movers (supply)

### M1. Kamau, owner-driver of a pickup or 3-tonne canter (primary)
- Has 1 truck, uses 2–3 casual loaders ("turn boys"). Gets jobs by phone/WhatsApp; idle mid-month.
- Low-end Android, comfortable with M-Pesa, WhatsApp, maybe Bolt/Uber.
- Needs: steady jobs on idle days, serious customers (not time-wasters), reviews that prove they're good, simple app in English/Swahili.

### M2. Small moving company (5–20 staff, 2–5 trucks)
- Has a website, a KRA PIN and sometimes goods-in-transit insurance. Owner/dispatcher assigns crews.
- Needs: a team account (several trucks and crew leads), a job calendar, invoices, a monthly statement.

### M3. Crew lead / loader (later)
- Can be marked on a job so the customer sees who will arrive.

## Customer journey (MVP)

1. **Land** from Google/TikTok/referral → "Where are you moving?" form (no signup yet), or browse the **mover directory**.
2. **Describe**: from/to (map pin + landmark text, floor, lift yes/no), house size, big items checklist, optional photos, date + time window, services wanted.
3. **See a typical price range** (price guide in 03) so they know what's fair.
4. **Sign up** with phone + SMS OTP to post.
5. **Receive offers** over 1–24 h: indicative price, truck, crew, rating, verified hires, badges.
6. **Chat and negotiate** with 1–5 movers in the app. Ask questions, send photos, counter-offer. Optionally both tap an **agreement summary** (price, date, crew, items).
7. **Share contact when ready**: reveal the mover's phone or share their own number/address. Safety tips shown here (no big deposits up front, pay the verified M-Pesa name).
8. **Finish offline**: confirm details on the phone/WhatsApp, move, pay the mover directly.
9. **Mark as hired** (prompted if they forget) and **review** the mover the day after the move. Report if something went wrong.

## Mover journey (MVP)

1. **Apply**: phone OTP → individual/company → ID, selfie, KRA PIN (optional for individuals), good conduct, vehicle(s) with photos and logbook/NTSA, optional insurance, service areas, M-Pesa registered name.
2. **Verification** by ops (target under 48 h).
3. **Public profile** with a shareable link (they can post it on WhatsApp/Facebook to collect reviews).
4. **Job feed**: matching requests with area, fuzzed location, size, date and price range. No customer contact.
5. **Send an offer** (counts against the free monthly allowance, credits, or unlimited on Pro).
6. **Chat**, revise the offer, get the customer's number when they share it, and finish the deal offline.
7. **"Customer hired me"** → customer confirms → review exchange.
8. **Grow**: reviews, badges, response-time stats; upgrade to Pro/Business or boost in an area when they want more jobs.

## Ops/admin journey
Verify movers, handle reports (no-shows, scams, price hikes), moderate reviews, ban and blocklist bad actors, tune the price guide, manage mover billing.

## Research plan before/alongside build (uses design:user-research method)

| Goal | Method | Who | Size |
|---|---|---|---|
| Validate move frequency, budget, booking channel, biggest fears | Short WhatsApp/Google Form survey + 8 interviews | Nairobi renters who moved in the last 12 months | 100 survey, 8 interviews |
| Will movers quote in-app, and pay a monthly plan (KSh 1,500) or per quote (KSh 100–300)? | 30-min interviews at truck stages (e.g. Ngara, Kangemi, Gikomba, Industrial Area) | Pickup/canter owners, small firms | 10–15 |
| Willingness to pay for insurance/packing | Price-sensitivity questions in survey | Customers | (above) |
| Usability of request form on a low-end phone | Prototype test, 5 users each side | Both | 10 |

Key interview questions for movers: How do you get jobs now? Typical price for a 1BR? How do you handle damage? Would you pay KSh 1,500/month for unlimited offers, or KSh 200 per offer? What makes a lead worth paying for? Do you have insurance or a KRA PIN?
