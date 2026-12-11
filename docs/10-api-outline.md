# 10. API outline

tRPC routers in `packages/api` at `/api/trpc`; Zod inputs from `packages/validators`. Procedure types: `public`, `authed`, `customer`, `mover` (approved unless noted), `admin`.

## me
`me.get`, `me.ensure`, `me.update`

## pricing
`pricing.estimate` public → `{low, high, recommended_vehicle_class, distance_km, rule_version}`

## directory (public, SEO)
- `directory.search` `{area?, vehicle_class?, house_size?, sort, cursor}` → mover cards (boosted first, labelled)
- `directory.mover` `{slug}` → public profile, vehicles, badges, reviews
- `directory.areas` → service areas with counts and price ranges (for `/movers-in/[area]` pages)

## requests (customer)
- `requests.create` (optionally `target_mover_id`) → open, estimate, schedule matching + window expiry
- `requests.list|get|cancel|extend`, `requests.uploadUrl`
- `requests.markHired` `{request_id, mover_id, agreed_price?, move_date?}`
- `requests.closeNoHire` `{request_id, reason}`

## feed (mover)
`feed.list`, `feed.get` → matched open requests with fuzzed location, no customer PII

## quotes
- `quotes.listForRequest` customer → quotes + mover cards (marks `viewed`)
- `quotes.create` mover → checks plan / free allowance / credits, debits a credit atomically
- `quotes.revise`, `quotes.withdraw` mover
- `quotes.shortlist`, `quotes.decline` customer

## conversations
- `conversations.list` party, `conversations.get`
- `conversations.start` customer `{mover_slug | quote_id}`
- `messages.list|send|markRead` (Supabase Realtime channel per conversation)
- `conversations.shareContact` customer → reveals the customer phone to that mover
- `conversations.shareAddress` customer
- `conversations.revealMoverPhone` customer → logs a `contact_shared` event, returns the mover's phone
- `agreements.propose|accept` party
- `conversations.block` party

## hires and reviews
- `hires.claim` mover `{request_id}` ("customer hired me") → customer gets a confirm prompt
- `hires.confirm|dispute` customer
- `reviews.create` party, `reviews.reply` mover, `reviews.listForMover` public

## reports
`reports.create` authed `{subject_user_id, category, description, evidence}`

## mover account
`mover.apply|update|docUploadUrl|addDocument|addVehicle|setAreas|stats` (views, quotes, hires, response time)

## billing (mover)
- `billing.plans` public
- `billing.subscribe` `{plan, period}` → STK push → `{transaction_id}`
- `billing.buyCredits` `{bundle}` → STK push
- `billing.buyBoost` `{area_id}` → STK push
- `billing.status` `{transaction_id}`, `billing.history`, `billing.credits` (balance + ledger)
- `billing.cancel` (stop renewal at period end)

## admin
`admin.movers.queue|get|approve|reject|suspend|ban`, `admin.documents.review`, `admin.requests.list|get`, `admin.conversations.get` (only for a reported conversation, logged), `admin.reports.list|action`, `admin.reviews.hide`, `admin.billing.list|refund|grantCredits`, `admin.pricing.get|publish`, `admin.metrics.overview`

## REST webhooks
- `POST /api/webhooks/billing/daraja` (STK callback) → verify → dedupe → mark transaction → activate plan / add credits / start boost
- `POST /api/webhooks/sms/delivery` (Africa's Talking DLR)
- `POST /api/webhooks/auth/sms-hook` (Supabase Auth OTP via Africa's Talking)
- `/api/inngest`

## Background jobs (Inngest)
| Function | Trigger |
|---|---|
| `match-request` | `request.created` → notify top movers; widen at +30 min if <3 quotes |
| `close-quote-window` | at `quote_window_ends_at` → expire quotes, refund credits for unviewed quotes, prompt the customer |
| `hire-followup` | +7 days after the window if no hire → "Did you find a mover?" |
| `review-prompt` | day after `move_date` of a hire |
| `confirm-hire-timeout` | mover claim + 48 h |
| `subscription-renewal` | daily: reminders −3/−1 days, STK on due date, grace, downgrade |
| `monthly-free-quotes` | 1st of the month: reset the free allowance |
| `boost-expiry`, `doc-expiry`, `recompute-mover-stats` | cron |
| `notify-unread` | message unread 30 min → SMS |

## Errors
Stable reason keys: `QUOTE_LIMIT_REACHED`, `NO_CREDITS`, `REQUEST_CLOSED`, `CONTACT_NOT_SHARED`, `NOT_A_PARTY`, `REVIEW_NOT_ALLOWED`, mapped to translated messages.
