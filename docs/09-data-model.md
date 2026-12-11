# 09. Data model

PostgreSQL + PostGIS, defined in Drizzle (`packages/db`). UUID v7 ids; `created_at`/`updated_at` on every table. Platform revenue amounts in integer **cents** (KSh × 100), `currency 'KES'`. Phones in E.164. **No move payments are stored**: only the optional, customer-reported agreed price.

## Enums
```
user_role:        customer | mover | admin | ops
mover_status:     applied | under_review | approved | rejected | suspended | banned
mover_type:       individual | company
doc_type:         national_id_front | national_id_back | selfie | kra_pin | driving_licence |
                  good_conduct | business_permit | git_insurance | logbook | ntsa_inspection | vehicle_photo
doc_status:       pending | approved | rejected | expired
vehicle_class:    pickup_1t | canter_3t | truck_5t | truck_7t | truck_10t
house_size:       single_items | bedsitter | studio | br1 | br2 | br3 | br4_plus | office_small | office_large
request_status:   draft | open | hired | closed_no_hire | expired | cancelled
quote_status:     sent | viewed | shortlisted | hired | declined | withdrawn | expired
hire_status:      claimed_by_customer | claimed_by_mover | confirmed | disputed
plan:             free | pro | business
billing_kind:     subscription | credits | boost | verification_fee
billing_status:   initiated | pending | succeeded | failed | refunded
report_category:  no_show | price_hiked | damage | theft | harassment | scam | fake_profile | spam | other
report_status:    open | investigating | actioned | dismissed
```

## Tables

**users**: `id`, `auth_user_id`, `phone` unique, `name`, `email?`, `role`, `locale` (en|sw), `is_banned`, `referral_code` unique, `referred_by?`

**movers**: `id`, `user_id` unique, `type`, `business_name?`, `slug` unique (public profile URL), `bio`, `kra_pin?`, `status`, `mpesa_registered_name?` (verified), `rating_avg`, `rating_count`, `hires_confirmed`, `response_rate`, `median_response_mins`, `strikes`, `accepts_same_day`, `base_location geography(Point)`, `approved_at?`, `rejection_reason?`

**mover_service_areas**: (`mover_id`, `area_id`)
**service_areas**: `id`, `name`, `slug`, `county`, `polygon?`, `active`
**mover_documents**: `id`, `mover_id`, `type`, `storage_path`, `status`, `expires_at?`, `reviewed_by?`, `review_note?`
**vehicles**: `id`, `mover_id`, `reg_number` unique, `class`, `capacity_kg`, `photos text[]`, `active`

**move_requests**: `id`, `customer_id`, `target_mover_id?` (set when sent from a directory profile), `status`, `house_size`, `pickup_area_id`, `pickup_point` (exact, private), `pickup_point_fuzzed` (≈500 m, shown to movers), `pickup_landmark`, `pickup_floor`, `pickup_has_lift`, `dropoff_*` (same), `distance_km`, `move_date`, `time_window`, `items jsonb`, `photos text[]`, `addons text[]`, `notes`, `estimate_low`, `estimate_high`, `pricing_rule_version`, `quote_window_ends_at`, `recommended_vehicle_class`

**quotes**: `id`, `request_id`, `mover_id`, `vehicle_id?`, `price` (indicative), `crew_size`, `includes text[]`, `notes`, `status`, `valid_until`, `viewed_at?`, `credit_entry_id?` (if paid with a credit). Unique (`request_id`, `mover_id`).
**quote_revisions**: `id`, `quote_id`, `price`, `note`, `created_by`, `created_at`

**conversations**: `id`, `request_id`, `quote_id?`, `customer_id`, `mover_id`, `customer_contact_shared_at?`, `address_shared_at?`, `last_message_at`, `blocked_by?`. Unique (`request_id`, `mover_id`).
**messages**: `id`, `conversation_id`, `sender_id`, `body`, `attachment_path?`, `kind` (text|photo|agreement|system), `flagged` bool, `read_at?`
**agreements**: `id`, `conversation_id`, `price`, `move_date`, `crew_size`, `items_summary`, `extras`, `proposed_by`, `accepted_by_customer_at?`, `accepted_by_mover_at?` (record only, not enforced)

**hires**: `id`, `request_id` unique, `mover_id`, `customer_id`, `status`, `agreed_price?` (customer-reported, for price-guide calibration), `move_date?`, `claimed_at`, `confirmed_at?`

**reviews**: `id`, `hire_id`, `author_id`, `subject_id`, `direction`, `rating` 1–5, `tags text[]`, `text?`, `reply?`, `verified_hire` bool, `visible_at`. Unique (`hire_id`, `direction`).

**reports**: `id`, `reporter_id`, `subject_user_id`, `conversation_id?`, `request_id?`, `category`, `description`, `evidence_paths text[]`, `status`, `outcome?`, `handled_by?`
**strikes**: `id`, `mover_id`, `report_id?`, `reason`, `created_by`
**blocklist**: `id`, `kind` (phone|national_id|vehicle_reg|device), `value_hash`, `reason`

**subscriptions**: `id`, `mover_id` unique, `plan`, `period` (monthly|yearly), `current_period_end`, `status` (active|grace|lapsed), `next_charge_at`
**billing_transactions**: `id`, `mover_id`, `kind`, `amount`, `status`, `provider`, `our_ref` unique, `provider_ref?` unique, `phone`, `raw_callback jsonb?`, `failure_reason?`
**credit_ledger**: `id`, `mover_id`, `delta` int, `reason` (purchase|quote_sent|refund_unviewed|admin_grant|monthly_free), `billing_transaction_id?`, `quote_id?`. Balance = sum(delta).
**boosts**: `id`, `mover_id`, `area_id`, `starts_at`, `ends_at`, `billing_transaction_id`

**notifications**: `id`, `user_id`, `channel`, `template`, `payload`, `status`, `provider_ref?`, `sent_at?`
**pricing_rules**: `id`, `version`, `active`, `rules jsonb`, `created_by`
**request_events**: `id`, `request_id`, `type` (posted, matched, quote_sent, contact_shared, hired, closed, …), `actor_id?`, `payload`. Append-only; powers the funnel analytics.
**push_tokens** (phase 2), **audit_log** (admin actions)

## Key indexes
`move_requests (status, move_date)`, GIST on points; `quotes (request_id, status)`, `quotes (mover_id, created_at)`; `conversations (customer_id)`, `(mover_id, last_message_at desc)`; `messages (conversation_id, created_at)`; `credit_ledger (mover_id)`; `billing_transactions (provider_ref)`; `boosts (area_id, ends_at)`; `movers (status, rating_avg)`.

## Invariants
- Max 5 non-withdrawn quotes per request; one hire per request.
- A free-tier mover can send a quote only if `monthly_free_remaining > 0` or credit balance > 0 (checked in a transaction with the credit debit).
- A credit spent on a quote the customer never viewed before expiry is refunded automatically.
- Exact pickup point and customer phone are never returned to a mover unless `address_shared_at` / `customer_contact_shared_at` is set on their conversation.
- A review requires a hire with status `confirmed`, or `claimed_*` older than 48 h and not disputed.
