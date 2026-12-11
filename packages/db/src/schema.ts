// Tables from docs/09-data-model.md. Billing transactions and boosts come with the billing slice (behind a flag).
import { HOUSE_SIZES, VEHICLE_CLASSES } from "@movinghub/core";
import {
  boolean, date, geometry, index, integer, jsonb, pgEnum, pgTable, primaryKey, real, smallint, text, timestamp, unique, uuid,
} from "drizzle-orm/pg-core";

export const userRole = pgEnum("user_role", ["customer", "mover", "admin", "ops"]);
export const moverStatus = pgEnum("mover_status", ["applied", "under_review", "approved", "rejected", "suspended", "banned"]);
export const moverType = pgEnum("mover_type", ["individual", "company"]);
export const docType = pgEnum("doc_type", [
  "national_id_front", "national_id_back", "selfie", "kra_pin", "driving_licence", "good_conduct",
  "business_permit", "git_insurance", "logbook", "ntsa_inspection", "vehicle_photo",
]);
export const docStatus = pgEnum("doc_status", ["pending", "approved", "rejected", "expired"]);
export const vehicleClass = pgEnum("vehicle_class", VEHICLE_CLASSES);
export const houseSize = pgEnum("house_size", HOUSE_SIZES);
export const requestStatus = pgEnum("request_status", ["draft", "open", "hired", "closed_no_hire", "expired", "cancelled"]);
export const quoteStatus = pgEnum("quote_status", ["sent", "viewed", "shortlisted", "hired", "declined", "withdrawn", "expired"]);
export const hireStatus = pgEnum("hire_status", ["claimed_by_customer", "claimed_by_mover", "confirmed", "disputed"]);
export const plan = pgEnum("plan", ["free", "pro", "business"]);
export const reportCategory = pgEnum("report_category", [
  "no_show", "price_hiked", "damage", "theft", "harassment", "scam", "fake_profile", "spam", "other",
]);
export const reportStatus = pgEnum("report_status", ["open", "investigating", "actioned", "dismissed"]);
export const messageKind = pgEnum("message_kind", ["text", "photo", "agreement", "system"]);
export const reviewDirection = pgEnum("review_direction", ["customer_to_mover", "mover_to_customer"]);

// shortcut: v4 ids from gen_random_uuid(); switch to uuidv7() when Supabase ships Postgres 18.
const id = () => uuid("id").primaryKey().defaultRandom();
const ts = (name: string) => timestamp(name, { withTimezone: true });
const stamps = { createdAt: ts("created_at").defaultNow().notNull(), updatedAt: ts("updated_at").defaultNow().notNull() };
const point = (name: string) => geometry(name, { type: "point", mode: "xy", srid: 4326 });

export const users = pgTable("users", {
  id: id(),
  authUserId: uuid("auth_user_id").unique(),
  phone: text("phone").notNull().unique(),
  name: text("name"),
  email: text("email"),
  role: userRole("role").notNull().default("customer"),
  locale: text("locale").notNull().default("en"),
  isBanned: boolean("is_banned").notNull().default(false),
  referralCode: text("referral_code").unique(),
  referredBy: uuid("referred_by"),
  ...stamps,
});

export const serviceAreas = pgTable("service_areas", {
  id: id(),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  county: text("county").notNull(),
  /** Approximate centre, used as the pickup/drop-off point until the customer drops a pin. */
  center: point("center"),
  active: boolean("active").notNull().default(true),
  ...stamps,
});

export const movers = pgTable("movers", {
  id: id(),
  userId: uuid("user_id").notNull().unique().references(() => users.id),
  type: moverType("type").notNull(),
  businessName: text("business_name"),
  slug: text("slug").notNull().unique(),
  bio: text("bio").notNull().default(""),
  kraPin: text("kra_pin"),
  status: moverStatus("status").notNull().default("applied"),
  mpesaRegisteredName: text("mpesa_registered_name"),
  ratingAvg: real("rating_avg").notNull().default(0),
  ratingCount: integer("rating_count").notNull().default(0),
  hiresConfirmed: integer("hires_confirmed").notNull().default(0),
  responseRate: real("response_rate"),
  medianResponseMins: integer("median_response_mins"),
  strikes: smallint("strikes").notNull().default(0),
  acceptsSameDay: boolean("accepts_same_day").notNull().default(false),
  baseLocation: point("base_location"),
  approvedAt: ts("approved_at"),
  rejectionReason: text("rejection_reason"),
  ...stamps,
}, (t) => [index().on(t.status, t.ratingAvg)]);

export const moverServiceAreas = pgTable("mover_service_areas", {
  moverId: uuid("mover_id").notNull().references(() => movers.id),
  areaId: uuid("area_id").notNull().references(() => serviceAreas.id),
}, (t) => [primaryKey({ columns: [t.moverId, t.areaId] })]);

export const moverDocuments = pgTable("mover_documents", {
  id: id(),
  moverId: uuid("mover_id").notNull().references(() => movers.id),
  type: docType("type").notNull(),
  storagePath: text("storage_path").notNull(),
  status: docStatus("status").notNull().default("pending"),
  expiresAt: date("expires_at"),
  reviewedBy: uuid("reviewed_by").references(() => users.id),
  reviewNote: text("review_note"),
  ...stamps,
});

export const vehicles = pgTable("vehicles", {
  id: id(),
  moverId: uuid("mover_id").notNull().references(() => movers.id),
  regNumber: text("reg_number").notNull().unique(),
  class: vehicleClass("class").notNull(),
  capacityKg: integer("capacity_kg"),
  photos: text("photos").array().notNull().default([]),
  active: boolean("active").notNull().default(true),
  ...stamps,
});

export const moveRequests = pgTable("move_requests", {
  id: id(),
  customerId: uuid("customer_id").notNull().references(() => users.id),
  targetMoverId: uuid("target_mover_id").references(() => movers.id),
  status: requestStatus("status").notNull().default("draft"),
  houseSize: houseSize("house_size").notNull(),
  pickupAreaId: uuid("pickup_area_id").notNull().references(() => serviceAreas.id),
  pickupPoint: point("pickup_point").notNull(), // exact, private
  pickupPointFuzzed: point("pickup_point_fuzzed").notNull(),
  pickupLandmark: text("pickup_landmark").notNull().default(""),
  pickupFloor: smallint("pickup_floor").notNull().default(0),
  pickupHasLift: boolean("pickup_has_lift").notNull().default(false),
  dropoffAreaId: uuid("dropoff_area_id").references(() => serviceAreas.id),
  dropoffPoint: point("dropoff_point").notNull(),
  dropoffPointFuzzed: point("dropoff_point_fuzzed").notNull(),
  dropoffLandmark: text("dropoff_landmark").notNull().default(""),
  dropoffFloor: smallint("dropoff_floor").notNull().default(0),
  dropoffHasLift: boolean("dropoff_has_lift").notNull().default(false),
  distanceKm: real("distance_km").notNull(),
  moveDate: date("move_date").notNull(),
  timeWindow: text("time_window"),
  items: jsonb("items").notNull().default([]),
  photos: text("photos").array().notNull().default([]),
  addons: text("addons").array().notNull().default([]),
  notes: text("notes").notNull().default(""),
  estimateLow: integer("estimate_low").notNull(),
  estimateHigh: integer("estimate_high").notNull(),
  pricingRuleVersion: integer("pricing_rule_version").notNull(),
  quoteWindowEndsAt: ts("quote_window_ends_at"),
  recommendedVehicleClass: vehicleClass("recommended_vehicle_class").notNull(),
  ...stamps,
}, (t) => [
  index().on(t.status, t.moveDate),
  index("move_requests_pickup_point_gist").using("gist", t.pickupPointFuzzed),
]);

export const quotes = pgTable("quotes", {
  id: id(),
  requestId: uuid("request_id").notNull().references(() => moveRequests.id),
  moverId: uuid("mover_id").notNull().references(() => movers.id),
  vehicleId: uuid("vehicle_id").references(() => vehicles.id),
  price: integer("price").notNull(), // whole KSh, indicative
  crewSize: smallint("crew_size").notNull(),
  includes: text("includes").array().notNull().default([]),
  notes: text("notes").notNull().default(""),
  status: quoteStatus("status").notNull().default("sent"),
  validUntil: ts("valid_until").notNull(),
  viewedAt: ts("viewed_at"),
  creditEntryId: uuid("credit_entry_id"),
  ...stamps,
}, (t) => [unique().on(t.requestId, t.moverId), index().on(t.requestId, t.status), index().on(t.moverId, t.createdAt)]);

export const quoteRevisions = pgTable("quote_revisions", {
  id: id(),
  quoteId: uuid("quote_id").notNull().references(() => quotes.id),
  price: integer("price").notNull(),
  note: text("note").notNull().default(""),
  createdBy: uuid("created_by").notNull().references(() => users.id),
  createdAt: ts("created_at").defaultNow().notNull(),
});

export const conversations = pgTable("conversations", {
  id: id(),
  requestId: uuid("request_id").notNull().references(() => moveRequests.id),
  quoteId: uuid("quote_id").references(() => quotes.id),
  customerId: uuid("customer_id").notNull().references(() => users.id),
  moverId: uuid("mover_id").notNull().references(() => movers.id),
  customerContactSharedAt: ts("customer_contact_shared_at"),
  addressSharedAt: ts("address_shared_at"),
  lastMessageAt: ts("last_message_at"),
  blockedBy: uuid("blocked_by").references(() => users.id),
  ...stamps,
}, (t) => [unique().on(t.requestId, t.moverId), index().on(t.customerId), index().on(t.moverId, t.lastMessageAt.desc())]);

export const messages = pgTable("messages", {
  id: id(),
  conversationId: uuid("conversation_id").notNull().references(() => conversations.id),
  senderId: uuid("sender_id").notNull().references(() => users.id),
  body: text("body").notNull().default(""),
  attachmentPath: text("attachment_path"),
  kind: messageKind("kind").notNull().default("text"),
  flagged: boolean("flagged").notNull().default(false),
  readAt: ts("read_at"),
  createdAt: ts("created_at").defaultNow().notNull(),
}, (t) => [index().on(t.conversationId, t.createdAt)]);

export const agreements = pgTable("agreements", {
  id: id(),
  conversationId: uuid("conversation_id").notNull().references(() => conversations.id),
  price: integer("price").notNull(),
  moveDate: date("move_date").notNull(),
  crewSize: smallint("crew_size"),
  itemsSummary: text("items_summary").notNull().default(""),
  extras: text("extras").notNull().default(""),
  proposedBy: uuid("proposed_by").notNull().references(() => users.id),
  acceptedByCustomerAt: ts("accepted_by_customer_at"),
  acceptedByMoverAt: ts("accepted_by_mover_at"),
  ...stamps,
});

export const hires = pgTable("hires", {
  id: id(),
  requestId: uuid("request_id").notNull().unique().references(() => moveRequests.id),
  moverId: uuid("mover_id").notNull().references(() => movers.id),
  customerId: uuid("customer_id").notNull().references(() => users.id),
  status: hireStatus("status").notNull(),
  agreedPrice: integer("agreed_price"), // customer-reported, for price-guide calibration
  moveDate: date("move_date"),
  claimedAt: ts("claimed_at").defaultNow().notNull(),
  confirmedAt: ts("confirmed_at"),
  ...stamps,
});

export const reviews = pgTable("reviews", {
  id: id(),
  hireId: uuid("hire_id").notNull().references(() => hires.id),
  authorId: uuid("author_id").notNull().references(() => users.id),
  subjectId: uuid("subject_id").notNull().references(() => users.id),
  direction: reviewDirection("direction").notNull(),
  rating: smallint("rating").notNull(),
  tags: text("tags").array().notNull().default([]),
  text: text("text"),
  reply: text("reply"),
  verifiedHire: boolean("verified_hire").notNull().default(false),
  visibleAt: ts("visible_at").notNull(),
  ...stamps,
}, (t) => [unique().on(t.hireId, t.direction)]);

export const reports = pgTable("reports", {
  id: id(),
  reporterId: uuid("reporter_id").notNull().references(() => users.id),
  subjectUserId: uuid("subject_user_id").notNull().references(() => users.id),
  conversationId: uuid("conversation_id").references(() => conversations.id),
  requestId: uuid("request_id").references(() => moveRequests.id),
  category: reportCategory("category").notNull(),
  description: text("description").notNull(),
  evidencePaths: text("evidence_paths").array().notNull().default([]),
  status: reportStatus("status").notNull().default("open"),
  outcome: text("outcome"),
  handledBy: uuid("handled_by").references(() => users.id),
  ...stamps,
});

export const strikes = pgTable("strikes", {
  id: id(),
  moverId: uuid("mover_id").notNull().references(() => movers.id),
  reportId: uuid("report_id").references(() => reports.id),
  reason: text("reason").notNull(),
  createdBy: uuid("created_by").notNull().references(() => users.id),
  createdAt: ts("created_at").defaultNow().notNull(),
});

export const blocklist = pgTable("blocklist", {
  id: id(),
  kind: text("kind", { enum: ["phone", "national_id", "vehicle_reg", "device"] }).notNull(),
  valueHash: text("value_hash").notNull(),
  reason: text("reason").notNull(),
  createdAt: ts("created_at").defaultNow().notNull(),
}, (t) => [unique().on(t.kind, t.valueHash)]);

export const subscriptions = pgTable("subscriptions", {
  id: id(),
  moverId: uuid("mover_id").notNull().unique().references(() => movers.id),
  plan: plan("plan").notNull().default("free"),
  period: text("period", { enum: ["monthly", "yearly"] }).notNull().default("monthly"),
  currentPeriodEnd: ts("current_period_end"),
  status: text("status", { enum: ["active", "grace", "lapsed"] }).notNull().default("active"),
  nextChargeAt: ts("next_charge_at"),
  ...stamps,
});

/** Append-only. Balance = sum(delta). */
export const creditLedger = pgTable("credit_ledger", {
  id: id(),
  moverId: uuid("mover_id").notNull().references(() => movers.id),
  delta: integer("delta").notNull(),
  reason: text("reason", { enum: ["purchase", "quote_sent", "refund_unviewed", "admin_grant", "monthly_free"] }).notNull(),
  quoteId: uuid("quote_id").references(() => quotes.id),
  createdAt: ts("created_at").defaultNow().notNull(),
}, (t) => [index().on(t.moverId)]);

export const pricingRules = pgTable("pricing_rules", {
  id: id(),
  version: integer("version").notNull().unique(),
  active: boolean("active").notNull().default(false),
  rules: jsonb("rules").notNull(),
  createdBy: uuid("created_by").references(() => users.id),
  createdAt: ts("created_at").defaultNow().notNull(),
});

/** Append-only funnel: posted → quoted → contact shared → hired. */
export const requestEvents = pgTable("request_events", {
  id: id(),
  requestId: uuid("request_id").notNull().references(() => moveRequests.id),
  type: text("type").notNull(),
  actorId: uuid("actor_id").references(() => users.id),
  payload: jsonb("payload").notNull().default({}),
  createdAt: ts("created_at").defaultNow().notNull(),
}, (t) => [index().on(t.requestId)]);

export const notifications = pgTable("notifications", {
  id: id(),
  userId: uuid("user_id").notNull().references(() => users.id),
  channel: text("channel", { enum: ["sms", "in_app", "email", "push"] }).notNull(),
  template: text("template").notNull(),
  payload: jsonb("payload").notNull().default({}),
  status: text("status", { enum: ["queued", "sent", "delivered", "failed"] }).notNull().default("queued"),
  providerRef: text("provider_ref"),
  sentAt: ts("sent_at"),
  createdAt: ts("created_at").defaultNow().notNull(),
});

export const auditLog = pgTable("audit_log", {
  id: id(),
  actorId: uuid("actor_id").notNull().references(() => users.id),
  action: text("action").notNull(),
  subjectType: text("subject_type").notNull(),
  subjectId: uuid("subject_id"),
  payload: jsonb("payload").notNull().default({}),
  createdAt: ts("created_at").defaultNow().notNull(),
});
