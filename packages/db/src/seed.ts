import { PRICING_RULES_V1 } from "@movinghub/core";
import { createDb, pricingRules, serviceAreas, users } from "./index";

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
console.log("seeded");
process.exit(0);
