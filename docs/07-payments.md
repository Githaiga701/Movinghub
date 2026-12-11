# 07. Payments (platform revenue only)

**MovingHub never handles payment for a move.** Customers pay movers directly, offline, however they agree (usually M-Pesa or cash). The only money the platform collects is **its own revenue from movers**: subscriptions, quote credits, boosts and (optionally) the verification fee.

Because we sell our own service to our own customers, collecting by M-Pesa to our own paybill is ordinary merchant activity. There is **no escrow and no third-party payout**, so the payment-service licensing concern from the earlier version no longer applies. (A normal Safaricom paybill/till for the company + KRA eTIMS invoicing for revenue is still needed.)

## What we collect
| Product | How | Renewal |
|---|---|---|
| Pro / Business plan | STK push (monthly or yearly) | M-Pesa has no automatic card-style recurring billing in Daraja STK; send an **STK push on the renewal date**, with SMS reminders 3 days and 1 day ahead and a 3-day grace period before downgrade. (M-Pesa Ratiba standing orders can be evaluated later.) |
| Quote credits | STK push for bundles (e.g. 5 = KSh 900, 10 = KSh 1,700, 25 = KSh 4,000) | One-off |
| Boost | STK push | One-off, 7 days |
| Verification fee | STK push at application (if enabled) | One-off |

## Provider
Simplest path: **Safaricom Daraja direct** (STK push / Lipa Na M-Pesa Online on our own paybill). No float is needed because there are no payouts. Alternatives (IntaSend, Paystack, Pesapal) are fine if we also want cards for diaspora-owned companies later. Keep a thin `BillingProvider` interface (`charge`, `handleCallback`, `getStatus`) with a **mock** for dev.

## Rules
- Mark paid only from a verified callback or server-side status query, never from the client.
- Idempotent callback handling (dedupe on provider receipt + our reference).
- STK timeout: query after 90 s, fail after 10 min.
- Amounts in integer cents, `KES`.
- Every purchase creates a `billing_transactions` row and, for credits, a `credit_ledger` entry (+N credits). Spending a credit is a −1 entry; refunding an unopened quote is +1. Balance = sum.
- Receipts by SMS + an in-app invoice page; eTIMS e-invoice for each sale (confirm obligations with an accountant).
- Refunds of subscriptions/credits are manual by ops in MVP (rare).
