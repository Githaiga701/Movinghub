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
