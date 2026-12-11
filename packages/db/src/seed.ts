import { PRICING_RULES_V1 } from "@movinghub/core";
import { inArray } from "drizzle-orm";
import { createDb, movers, moverServiceAreas, pricingRules, serviceAreas, users, vehicles } from "./index";

// Launch area (docs/13 #8). Idempotent: safe to re-run.
const AREAS: [name: string, county: string][] = [
  ["Westlands", "Nairobi"], ["Kilimani", "Nairobi"], ["Lang'ata", "Nairobi"], ["Kasarani", "Nairobi"],
  ["Embakasi", "Nairobi"], ["Dagoretti", "Nairobi"], ["Kibra", "Nairobi"], ["Roysambu", "Nairobi"],
  ["Ruaraka", "Nairobi"], ["Starehe", "Nairobi"], ["Makadara", "Nairobi"], ["Kamukunji", "Nairobi"],
  ["Mathare", "Nairobi"], ["Ruaka", "Kiambu"], ["Syokimau", "Machakos"], ["Kitengela", "Kajiado"], ["Rongai", "Kajiado"],
];
const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-");

const db = createDb();
await db.insert(serviceAreas).values(AREAS.map(([name, county]) => ({ name, county, slug: slug(name) }))).onConflictDoNothing();
await db.insert(pricingRules).values({ version: PRICING_RULES_V1.version, active: true, rules: PRICING_RULES_V1 }).onConflictDoNothing();
await db.insert(users).values({ phone: "+254700000000", name: "Local Admin", role: "admin" }).onConflictDoNothing();

// Demo data for local dev and tests. Phones are in the unassigned +2547000001xx range.
type Demo = { name: string; type: "individual" | "company"; areas: string[]; fleet: ["pickup_1t" | "canter_3t" | "truck_5t" | "truck_7t" | "truck_10t", string][]; rating: [number, number]; hires: number; sameDay?: boolean; status?: "approved" | "under_review" };
const DEMO_MOVERS: Demo[] = [
  { name: "Swift Movers Kenya", type: "company", areas: ["westlands", "kilimani", "ruaka"], fleet: [["truck_5t", "KDA 101A"], ["truck_10t", "KDA 102A"]], rating: [4.8, 42], hires: 51, sameDay: true },
  { name: "Mama Njeri Movers", type: "individual", areas: ["kasarani", "roysambu", "ruaraka"], fleet: [["canter_3t", "KCX 201B"]], rating: [4.6, 18], hires: 22 },
  { name: "Rongai Haulage", type: "company", areas: ["rongai", "lang-ata", "kibra"], fleet: [["canter_3t", "KDB 301C"], ["truck_7t", "KDB 302C"]], rating: [4.4, 27], hires: 30 },
  { name: "Kitengela Express", type: "individual", areas: ["kitengela", "syokimau", "embakasi"], fleet: [["pickup_1t", "KCY 401D"]], rating: [4.9, 6], hires: 7, sameDay: true },
  { name: "Eastlands Shifters", type: "company", areas: ["embakasi", "makadara", "kamukunji"], fleet: [["truck_5t", "KDC 501E"]], rating: [4.2, 33], hires: 40 },
  { name: "Juma Pickup Services", type: "individual", areas: ["starehe", "mathare", "kamukunji"], fleet: [["pickup_1t", "KCZ 601F"]], rating: [4.7, 11], hires: 12, sameDay: true },
  { name: "Highrise Movers", type: "company", areas: ["kilimani", "westlands", "dagoretti"], fleet: [["truck_7t", "KDD 701G"], ["truck_10t", "KDD 702G"]], rating: [4.5, 64], hires: 80 },
  { name: "Syokimau Movers", type: "individual", areas: ["syokimau", "embakasi"], fleet: [["canter_3t", "KDE 801H"]], rating: [3.9, 9], hires: 10 },
  { name: "Ruaka Relocations", type: "company", areas: ["ruaka", "westlands", "roysambu"], fleet: [["truck_5t", "KDF 901J"]], rating: [4.6, 21], hires: 25 },
  { name: "Langata Light Moves", type: "individual", areas: ["lang-ata", "kibra", "dagoretti"], fleet: [["pickup_1t", "KDG 111K"], ["canter_3t", "KDG 112K"]], rating: [0, 0], hires: 0 },
  { name: "Pending Applicant Ltd", type: "company", areas: ["westlands"], fleet: [["canter_3t", "KDH 121L"]], rating: [0, 0], hires: 0, status: "under_review" },
];
const CUSTOMERS = ["Wanjiku Kamau", "Otieno Ochieng", "Amina Hassan"];

const moverPhones = DEMO_MOVERS.map((_, i) => `+254700000${101 + i}`);
await db.insert(users).values([
  ...DEMO_MOVERS.map((m, i) => ({ phone: moverPhones[i]!, name: m.name, role: "mover" as const })),
  ...CUSTOMERS.map((name, i) => ({ phone: `+254700000${201 + i}`, name, role: "customer" as const })),
]).onConflictDoNothing();
const userIds = new Map((await db.select({ id: users.id, phone: users.phone }).from(users).where(inArray(users.phone, moverPhones))).map((u) => [u.phone, u.id]));
await db.insert(movers).values(DEMO_MOVERS.map((m, i) => ({
  userId: userIds.get(moverPhones[i]!)!,
  type: m.type,
  businessName: m.type === "company" ? m.name : null,
  slug: slug(m.name),
  bio: `${m.name}: house and office moves around ${m.areas.join(", ")}.`,
  status: m.status ?? "approved",
  mpesaRegisteredName: m.name.toUpperCase(),
  ratingAvg: m.rating[0],
  ratingCount: m.rating[1],
  hiresConfirmed: m.hires,
  medianResponseMins: 15 + i * 7,
  acceptsSameDay: m.sameDay ?? false,
  approvedAt: m.status ? null : new Date(),
}))).onConflictDoNothing();
const moverIds = new Map((await db.select({ id: movers.id, slug: movers.slug }).from(movers)).map((m) => [m.slug, m.id]));
const areaIds = new Map((await db.select({ id: serviceAreas.id, slug: serviceAreas.slug }).from(serviceAreas)).map((a) => [a.slug, a.id]));
const CAPACITY = { pickup_1t: 1000, canter_3t: 3000, truck_5t: 5000, truck_7t: 7000, truck_10t: 10000 };
for (const m of DEMO_MOVERS) {
  const moverId = moverIds.get(slug(m.name))!;
  await db.insert(vehicles).values(m.fleet.map(([cls, reg]) => ({ moverId, class: cls, regNumber: reg, capacityKg: CAPACITY[cls] }))).onConflictDoNothing();
  await db.insert(moverServiceAreas).values(m.areas.map((a) => ({ moverId, areaId: areaIds.get(a)! }))).onConflictDoNothing();
}
console.log("seeded");
process.exit(0);
