import type { Point } from "./privacy";
import { VEHICLE_CLASSES, type VehicleClass } from "./pricing";

// Nairobi roads wind; straight-line distance × 1.3 is a fair stand-in.
const ROAD_FACTOR = 1.3;

/** Road distance estimate in km, rounded to 0.1. shortcut: replace with Google Routes once the Maps key exists. */
export function roadDistanceKm(a: Point, b: Point): number {
  const rad = (d: number) => (d * Math.PI) / 180;
  const h = Math.sin(rad(b.lat - a.lat) / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lng - a.lng) / 2) ** 2;
  return Math.round(2 * 6371 * Math.asin(Math.sqrt(h)) * ROAD_FACTOR * 10) / 10;
}

/** A vehicle fits a job if it is at least the recommended size. */
export const vehicleFits = (vehicle: VehicleClass, recommended: VehicleClass) =>
  VEHICLE_CLASSES.indexOf(vehicle) >= VEHICLE_CLASSES.indexOf(recommended);
