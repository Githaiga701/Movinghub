export const HOUSE_SIZES = ["single_items", "bedsitter", "studio", "br1", "br2", "br3", "br4_plus", "office_small", "office_large"] as const;
export type HouseSize = (typeof HOUSE_SIZES)[number];
export const VEHICLE_CLASSES = ["pickup_1t", "canter_3t", "truck_5t", "truck_7t", "truck_10t"] as const;
export type VehicleClass = (typeof VEHICLE_CLASSES)[number];
export const ADDONS = ["packing", "cleaning", "tv_mount", "dstv_reinstall"] as const;
export type Addon = (typeof ADDONS)[number];

type SizeRule = { vehicle: VehicleClass; base: number; perKm: number; perFloor: number; packing: number };

/** Amounts in whole KSh. Stored as JSON in `pricing_rules.rules`. Source: docs/03-business-model.md */
export type PricingRules = {
  version: number;
  sizes: Record<HouseSize, SizeRule>;
  addons: Record<Exclude<Addon, "packing">, number>;
  monthEndMultiplier: number;
  rangeLow: number;
  rangeHigh: number;
};

// shortcut: office sizes, studio and packing for small/4BR+ are not in the spec table; mapped to the nearest row until ops sets real values.
export const PRICING_RULES_V1: PricingRules = {
  version: 1,
  sizes: {
    single_items: { vehicle: "pickup_1t", base: 1_500, perKm: 60, perFloor: 200, packing: 1_500 },
    bedsitter: { vehicle: "canter_3t", base: 4_000, perKm: 80, perFloor: 300, packing: 2_500 },
    studio: { vehicle: "canter_3t", base: 4_000, perKm: 80, perFloor: 300, packing: 2_500 },
    br1: { vehicle: "canter_3t", base: 7_500, perKm: 100, perFloor: 500, packing: 2_500 },
    br2: { vehicle: "truck_5t", base: 12_000, perKm: 120, perFloor: 700, packing: 4_000 },
    br3: { vehicle: "truck_7t", base: 18_000, perKm: 150, perFloor: 1_000, packing: 6_000 },
    br4_plus: { vehicle: "truck_10t", base: 25_000, perKm: 180, perFloor: 1_200, packing: 8_000 },
    office_small: { vehicle: "truck_5t", base: 12_000, perKm: 120, perFloor: 700, packing: 4_000 },
    office_large: { vehicle: "truck_10t", base: 25_000, perKm: 180, perFloor: 1_200, packing: 8_000 },
  },
  addons: { cleaning: 2_000, tv_mount: 1_000, dstv_reinstall: 1_500 },
  monthEndMultiplier: 1.15,
  rangeLow: 0.85,
  rangeHigh: 1.25,
};

export type EstimateInput = {
  houseSize: HouseSize;
  distanceKm: number;
  /** Floors climbed without a lift, pickup + drop-off combined. */
  floorsWithoutLift: number;
  addons: Addon[];
  moveDate: Date;
};

export type Estimate = { low: number; high: number; recommendedVehicleClass: VehicleClass; ruleVersion: number };

/** Month-end = days 28–31 and 1–5 (Nairobi), when most rent changes and demand peaks. */
export const isMonthEnd = (date: Date) => {
  const day = Number(new Intl.DateTimeFormat("en-GB", { day: "numeric", timeZone: "Africa/Nairobi" }).format(date));
  return day >= 28 || day <= 5;
};

const round100 = (n: number) => Math.round(n / 100) * 100;

export function estimate(input: EstimateInput, rules: PricingRules = PRICING_RULES_V1): Estimate {
  if (!(input.distanceKm >= 0) || !(input.floorsWithoutLift >= 0)) throw new RangeError("distance and floors must be >= 0");
  const size = rules.sizes[input.houseSize];
  const addons = [...new Set(input.addons)].reduce((sum, a) => sum + (a === "packing" ? size.packing : rules.addons[a]), 0);
  const raw = size.base + input.distanceKm * size.perKm + input.floorsWithoutLift * size.perFloor + addons;
  const mid = raw * (isMonthEnd(input.moveDate) ? rules.monthEndMultiplier : 1);
  return {
    low: round100(mid * rules.rangeLow),
    high: round100(mid * rules.rangeHigh),
    recommendedVehicleClass: size.vehicle,
    ruleVersion: rules.version,
  };
}
