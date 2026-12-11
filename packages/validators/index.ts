import { ADDONS, HOUSE_SIZES, VEHICLE_CLASSES } from "@movinghub/core";
import { z } from "zod";

export const estimateInput = z.object({
  houseSize: z.enum(HOUSE_SIZES),
  // shortcut: distance comes from the client until Google Routes is wired in (needs the Maps key).
  distanceKm: z.number().min(0).max(500),
  floorsWithoutLift: z.number().int().min(0).max(60),
  addons: z.array(z.enum(ADDONS)).max(ADDONS.length).default([]),
  moveDate: z.coerce.date(),
});

export const meUpdateInput = z.object({
  name: z.string().trim().min(1).max(80).optional(),
  locale: z.enum(["en", "sw"]).optional(),
});

export const directorySearchInput = z.object({
  area: z.string().max(60).optional(),
  vehicleClass: z.enum(VEHICLE_CLASSES).optional(),
  cursor: z.number().int().min(0).default(0),
  limit: z.number().int().min(1).max(50).default(20),
});

export const slugInput = z.object({ slug: z.string().min(1).max(80) });

const DOC_TYPES = [
  "national_id_front", "national_id_back", "selfie", "kra_pin", "driving_licence", "good_conduct",
  "business_permit", "git_insurance", "logbook", "ntsa_inspection", "vehicle_photo",
] as const;
export const docTypeInput = z.object({ type: z.enum(DOC_TYPES) });

export const moverApplyInput = z.object({
  type: z.enum(["individual", "company"]),
  name: z.string().trim().min(2).max(80),
  bio: z.string().trim().max(1000).default(""),
  kraPin: z.string().trim().regex(/^[AP]\d{9}[A-Z]$/i).toUpperCase().optional(),
  acceptsSameDay: z.boolean().default(false),
});
export const moverUpdateInput = moverApplyInput.pick({ bio: true, kraPin: true, acceptsSameDay: true }).partial();
export const setAreasInput = z.object({ areaSlugs: z.array(z.string().max(60)).min(1).max(30) });
export const addVehicleInput = z.object({
  // Kenyan plates, stored as "KDA 123A" whatever spacing was typed, so the unique index catches duplicates.
  regNumber: z.string().toUpperCase().transform((s) => s.replace(/\s+/g, "").replace(/^(K[A-Z]{2})/, "$1 ")).pipe(z.string().regex(/^K[A-Z]{2} \d{3}[A-Z]?$/)),
  class: z.enum(VEHICLE_CLASSES),
  capacityKg: z.number().int().min(100).max(40_000).optional(),
});
export const addDocumentInput = z.object({
  type: z.enum(DOC_TYPES),
  path: z.string().min(1).max(200),
  expiresAt: z.iso.date().optional(),
});

export const idInput = z.object({ id: z.uuid() });
export const reviewDocumentInput = z.object({ id: z.uuid(), decision: z.enum(["approved", "rejected"]), note: z.string().trim().max(500).optional() });
export const setMoverStatusInput = z.object({
  id: z.uuid(),
  status: z.enum(["approved", "rejected", "suspended", "banned"]),
  reason: z.string().trim().max(500).optional(),
});

const place = z.object({
  areaSlug: z.string().max(60),
  /** Optional pin; defaults to the area's centre. Kept within greater Nairobi. */
  point: z.object({ lat: z.number().min(-1.6).max(-1.0), lng: z.number().min(36.6).max(37.1) }).optional(),
  landmark: z.string().trim().max(200).default(""),
  floor: z.number().int().min(0).max(40).default(0),
  hasLift: z.boolean().default(false),
});

export const createRequestInput = z.object({
  houseSize: z.enum(HOUSE_SIZES),
  pickup: place,
  dropoff: place,
  moveDate: z.iso.date(),
  timeWindow: z.enum(["morning", "afternoon", "evening", "flexible"]).default("flexible"),
  addons: z.array(z.enum(ADDONS)).max(ADDONS.length).default([]),
  notes: z.string().trim().max(1000).default(""),
  /** Set when the customer asks one mover from their directory profile. */
  targetMoverSlug: z.string().max(80).optional(),
});

export const createQuoteInput = z.object({
  requestId: z.uuid(),
  price: z.number().int().min(500).max(1_000_000),
  crewSize: z.number().int().min(1).max(30),
  vehicleId: z.uuid().optional(),
  includes: z.array(z.string().trim().min(1).max(60)).max(10).default([]),
  notes: z.string().trim().max(1000).default(""),
});
