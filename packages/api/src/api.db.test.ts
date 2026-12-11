// Runs against a migrated, seeded database (DATABASE_URL). CI's db job runs it with `pnpm --filter @movinghub/api test:db`.
import { createDb, users } from "@movinghub/db";
import { eq } from "drizzle-orm";
import { afterAll, describe, expect, it } from "vitest";
import { createCaller } from "./index";
import { fakeStorage } from "./test-utils";

const db = createDb();
const anon = createCaller({ db, authUser: null, storage: fakeStorage });
const as = (id: string, phone: string) => createCaller({ db, authUser: { id, phone }, storage: fakeStorage });
const NEW_PHONE = "+254799999901";

afterAll(async () => {
  await db.delete(users).where(eq(users.phone, NEW_PHONE));
  await db.$client.end();
});

describe("me", () => {
  it("needs sign-in", async () => {
    await expect(anon.me.get()).rejects.toMatchObject({ code: "UNAUTHORIZED" });
    await expect(anon.me.ensure()).rejects.toMatchObject({ code: "UNAUTHORIZED" });
  });
  it("creates the user once, then returns the same row", async () => {
    const me = as(crypto.randomUUID(), NEW_PHONE);
    await expect(me.me.get()).rejects.toMatchObject({ code: "PRECONDITION_FAILED" });
    const first = await me.me.ensure();
    const second = await me.me.ensure();
    expect(second.id).toBe(first.id);
    expect(first).toMatchObject({ phone: NEW_PHONE, role: "customer" });
    expect((await me.me.update({ name: "Test User", locale: "sw" })).locale).toBe("sw");
  });
  it("links a verified phone to an existing (seeded) user", async () => {
    const authId = crypto.randomUUID();
    const user = await as(authId, "+254700000201").me.ensure();
    expect(user).toMatchObject({ name: "Wanjiku Kamau", authUserId: authId });
  });
  it("blocks banned users", async () => {
    const authId = crypto.randomUUID();
    const me = as(authId, NEW_PHONE);
    await me.me.ensure();
    await db.update(users).set({ isBanned: true }).where(eq(users.phone, NEW_PHONE));
    await expect(me.me.get()).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(me.me.ensure()).rejects.toMatchObject({ code: "FORBIDDEN" });
  });
});

describe("directory", () => {
  it("lists only approved movers, best rated first, without contact details", async () => {
    const { movers } = await anon.directory.search({ limit: 50 });
    expect(movers).toHaveLength(10);
    expect(movers.map((m) => m.slug)).not.toContain("pending-applicant-ltd");
    expect(movers[0]!.slug).toBe("swift-movers-kenya");
    for (const m of movers) expect(Object.keys(m).sort()).toEqual(
      ["hiresConfirmed", "medianResponseMins", "name", "ratingAvg", "ratingCount", "slug", "type", "vehicleClasses"]);
  });
  it("filters by area and vehicle and pages", async () => {
    const ruaka = await anon.directory.search({ area: "ruaka" });
    expect(ruaka.movers.map((m) => m.slug).sort()).toEqual(["ruaka-relocations", "swift-movers-kenya"]);
    const pickups = await anon.directory.search({ vehicleClass: "pickup_1t" });
    expect(pickups.movers.every((m) => m.vehicleClasses.includes("pickup_1t"))).toBe(true);
    const page1 = await anon.directory.search({ limit: 4 });
    const page2 = await anon.directory.search({ limit: 4, cursor: page1.nextCursor! });
    expect(page2.movers[0]!.slug).not.toBe(page1.movers[0]!.slug);
  });
  it("serves a public profile without phone, and hides unapproved movers", async () => {
    const p = await anon.directory.mover({ slug: "rongai-haulage" });
    expect(p.areas.map((a) => a.slug)).toContain("rongai");
    expect(p.vehicles).toHaveLength(2);
    expect(JSON.stringify(p)).not.toMatch(/\+2547|phone|userId|KDB/);
    await expect(anon.directory.mover({ slug: "pending-applicant-ltd" })).rejects.toMatchObject({ code: "NOT_FOUND" });
  });
  it("counts approved movers per area", async () => {
    const areas = await anon.directory.areas();
    expect(areas.find((a) => a.slug === "westlands")?.movers).toBe(3); // the 4th Westlands mover is still under review
  });
});

describe("pricing", () => {
  it("estimates and validates input", async () => {
    const e = await anon.pricing.estimate({ houseSize: "br1", distanceKm: 10, floorsWithoutLift: 2, addons: ["packing", "cleaning"], moveDate: new Date("2027-01-15") });
    expect(e.low).toBe(11_900);
    await expect(anon.pricing.estimate({ houseSize: "castle" as never, distanceKm: 1, floorsWithoutLift: 0, moveDate: new Date() })).rejects.toMatchObject({ code: "BAD_REQUEST" });
  });
});
