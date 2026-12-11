# 06. Trust and safety

Because MovingHub does not hold money, it **cannot refund or guarantee** a move. Trust comes from three things only: **who gets in** (verification), **what others say** (reviews), and **how fast bad actors are removed** (reports and enforcement). Say this plainly in the product so customers aren't misled.

## Mover verification (gate to quoting)

| Check | MVP how | Later |
|---|---|---|
| Phone ownership | SMS OTP | — |
| National ID | Upload front/back + selfie; manual match by ops | Automated KYC + liveness (e.g. Smile ID) with IPRS lookup |
| KRA PIN | Required for companies, optional for individuals | KRA PIN checker |
| Vehicle | Reg number, logbook or NTSA inspection photo, 4 truck photos | NTSA lookup |
| Driving licence | Photo | — |
| Certificate of Good Conduct (DCI) | Required for the account holder | Yearly re-check |
| Business permit | Companies only | — |
| Goods-in-transit insurance | Optional → "Insured" badge (shown with expiry date) | — |
| Intro call | 10-min call by ops | — |

Badges shown on profiles: **ID verified**, **Vehicle verified**, **Good conduct**, **Insured**, **Pro/Business** (paid plan, labelled so it is not mistaken for a quality badge). Documents in a private bucket with signed URLs; expiry reminders 30 days ahead; auto-hide expired badges.

## Customer protection without escrow
- **Safety tips at the moment of contact reveal**: "Don't pay a large deposit before the truck arrives. Agree the full price, crew and items in chat first. Pay on M-Pesa to the number in the mover's verified profile."
- **Agreement summary**: a button in chat that both sides tap to confirm price, date, crew, items and extras. It is stored as a record (not a contract enforced by us) and useful in disputes and reviews.
- **Verified M-Pesa name**: the mover's profile shows the M-Pesa registered name ops checked during verification, so customers can spot scam numbers.
- Share-my-move link and an emergency contact list (phase 2).

## Reviews (the main trust signal)
- A review is allowed only where a **conversation existed** and the request was **marked hired** (by the customer, or by the mover and not disputed). Two-way.
- 1–5 stars + tags ("On time", "Careful", "Price as agreed", "Rude", "Late", "Damaged items", "Raised price on the day") + text.
- Double-blind for 7 days. Bayesian ranking score (prior 4.5, weight 5).
- **"Verified hire"** label when both sides confirmed the hire.
- Movers can reply once. Removal only for abuse/PII/fraud.
- Fake review controls: one review per hire, device/phone fingerprinting, flag reviews from accounts created the same day as the request, ops audit of sudden rating jumps.

## Reports and enforcement
- **Report** button on profiles, quotes and chats: no-show, price hiked on the day, damage/theft, harassment, scam/deposit taken, fake profile.
- Ops triage within 24 h. Outcomes: warning, strike, badge removed, suspension, ban; police-report support letter for theft/fraud.
- 3 strikes or 1 proven fraud/theft → ban, and the ID/phone/vehicle reg is blocklisted from re-registering.
- Ops decisions logged in `audit_log`. The platform **does not mediate money**; it communicates that clearly.

## Fraud patterns to guard against
| Pattern | Control |
|---|---|
| Fake mover collects a deposit and vanishes | ID + selfie + good conduct; deposit warning in chat; verified M-Pesa name on profile; fast ban + blocklist |
| Price hiked on loaded truck | Agreement summary in chat; "Raised price" review tag weighs heavily in ranking |
| Movers spamming customers off-platform | Contact hidden until the customer shares it; report → strike |
| Fake reviews | Only after conversation + hire; fingerprinting; audits |
| Credit/subscription fraud | Payments only via STK to our paybill, server-verified |

## Data protection (Kenya Data Protection Act 2019)
- Register with the **ODPC** as a data controller before launch.
- Consent + privacy policy at signup; purpose limitation; data minimisation (keep verification results, purge raw ID images after 12 months).
- Chat messages: retain 12 months after the last activity, then delete (keep reported conversations as evidence).
- Breach notification to the ODPC within 72 h; export/delete account on request.
- Confirm cross-border hosting rules with counsel.
