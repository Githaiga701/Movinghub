// Requests → matching feed → quotes, through the API. Needs the seeded database.
import { nairobiToday } from "@movinghub/core";
import { createDb, moveRequests, movers, quotes, requestEvents, users } from "@movinghub/db";
import { eq, inArray } from "drizzle-orm";
import { afterAll, describe, expect, it } from "vitest";
import { createCaller } from "./index";
import { fakeStorage } from "./test-utils";

const db = createDb();
const CUSTOMER = "+254799999931";
const OTHER_CUSTOMER = "+254799999932";
const as = async (phone: string) => {
  const c = createCaller({ db, authUser: { id: crypto.randomUUID(), phone }, storage: fakeStorage });
  await c.me.ensure();
  return c;
};
const daysAhead = (n: number) => nairobiToday(new Date(Date.now() + n * 86_400_000));
// Seeded movers (packages/db/src/seed.ts).
const SWIFT = "+254700000101"; // Kilimani/Westlands/Ruaka, 5 t + 10 t
const MAMA_NJERI = "+254700000102"; // Kasarani/Roysambu/Ruaraka, 3 t
const KITENGELA = "+254700000104"; // Kitengela/Syokimau/Embakasi, pickup, same-day
const EASTLANDS = "+254700000105"; // Embakasi/Makadara/Kamukunji, 5 t, no same-day
const HIGHRISE = "+254700000107"; // Kilimani/Westlands/Dagoretti, 7 t + 10 t

afterAll(async () => {
  const ids = (await db.select({ id: moveRequests.id }).from(moveRequests).innerJoin(users, eq(users.id, moveRequests.customerId))
    .where(inArray(users.phone, [CUSTOMER, OTHER_CUSTOMER]))).map((r) => r.id);
  if (ids.length) {
    await db.delete(requestEvents).where(inArray(requestEvents.requestId, ids));
    await db.delete(quotes).where(inArray(quotes.requestId, ids));
    await db.delete(moveRequests).where(inArray(moveRequests.id, ids));
  }
  await db.delete(users).where(inArray(users.phone, [CUSTOMER, OTHER_CUSTOMER]));
  await db.$client.end();
});

const oneBedroom = {
  houseSize: "br1" as const,
  pickup: { areaSlug: "kilimani", point: { lat: -1.29213, lng: 36.78561 }, landmark: "Blue gate, Hse 14", floor: 3 },
  dropoff: { areaSlug: "westlands", landmark: "Opposite Sarit" },
  moveDate: daysAhead(10),
  addons: ["packing" as const],
};

describe("move requests, matching and quotes", () => {
  it("posts a request with an instant estimate and shows it only to matching movers, without customer details", async () => {
    const customer = await as(CUSTOMER);
    const r = await customer.requests.create(oneBedroom);
    expect(r).toMatchObject({ status: "open", recommendedVehicleClass: "canter_3t", pricingRuleVersion: 1 });
    expect(r.distanceKm).toBeGreaterThan(2);
    expect(r.estimateLow).toBeLessThan(r.estimateHigh);
    expect(r.quoteWindowEndsAt!.getTime() - Date.now()).toBeGreaterThan(23 * 3600_000);
    expect((await customer.requests.list())[0]).toMatchObject({ id: r.id, quotes: 0 });

    const swiftFeed = await (await as(SWIFT)).feed.list();
    const seen = swiftFeed.find((f) => f.id === r.id)!;
    expect(seen).toBeDefined();
    expect(JSON.stringify(seen)).not.toMatch(/Blue gate|Sarit|customer|\+2547/);
    expect(seen.pickupPoint).not.toEqual(oneBedroom.pickup.point);
    expect(Math.abs(seen.pickupPoint.lat - oneBedroom.pickup.point.lat)).toBeLessThan(0.005);
    expect((await (await as(MAMA_NJERI)).feed.list()).map((f) => f.id)).not.toContain(r.id); // wrong area

    await expect(customer.feed.list()).rejects.toMatchObject({ code: "NOT_FOUND" }); // not a mover
    await expect(customer.requests.create({ ...oneBedroom, moveDate: "2020-01-01" })).rejects.toMatchObject({ code: "BAD_REQUEST" });
    await expect((await as(OTHER_CUSTOMER)).requests.get({ id: r.id })).rejects.toMatchObject({ code: "NOT_FOUND" });
  });

  it("takes quotes up to the cap, once per mover, and lets the customer view, shortlist and decline", async () => {
    const customer = await as(CUSTOMER);
    const r = await customer.requests.create(oneBedroom);
    const swift = await as(SWIFT);
    const vehicle = (await swift.mover.get()).vehicles[0]!;
    const q = await swift.quotes.create({ requestId: r.id, price: 15_000, crewSize: 3, vehicleId: vehicle.id, includes: ["Packing"] });
    expect(q.status).toBe("sent");
    await expect(swift.quotes.create({ requestId: r.id, price: 14_000, crewSize: 3 })).rejects.toMatchObject({ code: "NOT_FOUND" });
    expect((await swift.feed.list()).map((f) => f.id)).not.toContain(r.id);

    // Fill the request to 5 quotes, then a 6th mover can't quote.
    const others = await db.select({ id: movers.id }).from(movers).innerJoin(users, eq(users.id, movers.userId))
      .where(inArray(users.phone, ["+254700000102", "+254700000103", "+254700000105", "+254700000106"]));
    await db.insert(quotes).values(others.map((m) => ({ requestId: r.id, moverId: m.id, price: 16_000, crewSize: 3, validUntil: new Date(Date.now() + 864e5) })));
    const highrise = await as(HIGHRISE);
    expect((await highrise.feed.list()).map((f) => f.id)).not.toContain(r.id);
    await expect(highrise.quotes.create({ requestId: r.id, price: 13_000, crewSize: 4 })).rejects.toMatchObject({ code: "NOT_FOUND" });

    // Withdrawing frees a slot.
    await swift.quotes.withdraw({ id: q.id });
    expect((await highrise.feed.list()).map((f) => f.id)).toContain(r.id);
    const hq = await highrise.quotes.create({ requestId: r.id, price: 13_000, crewSize: 4 });

    expect((await customer.requests.list()).find((x) => x.id === r.id)?.quotes).toBe(5);
    const list = await customer.quotes.listForRequest({ id: r.id });
    expect(list).toHaveLength(5);
    expect(list[0]).toMatchObject({ id: hq.id, price: 13_000, status: "viewed", mover: { slug: "highrise-movers" } });
    expect(JSON.stringify(list)).not.toMatch(/\+2547/);
    await customer.quotes.shortlist({ id: hq.id });
    await expect((await as(OTHER_CUSTOMER)).quotes.decline({ id: hq.id })).rejects.toMatchObject({ code: "NOT_FOUND" });
    await customer.quotes.decline({ id: hq.id });
    await expect(highrise.quotes.withdraw({ id: hq.id })).rejects.toMatchObject({ code: "CONFLICT" });

    await customer.requests.cancel({ id: r.id });
    await expect(customer.requests.cancel({ id: r.id })).rejects.toMatchObject({ code: "CONFLICT" });
  });

  it("sends directory requests only to the chosen mover, and same-day jobs only to same-day movers", async () => {
    const customer = await as(CUSTOMER);
    const direct = await customer.requests.create({ ...oneBedroom, houseSize: "single_items", pickup: { areaSlug: "rongai" }, targetMoverSlug: "mama-njeri-movers" });
    const mama = (await (await as(MAMA_NJERI)).feed.list()).find((f) => f.id === direct.id);
    expect(mama?.direct).toBe(true);
    expect((await (await as(SWIFT)).feed.list()).map((f) => f.id)).not.toContain(direct.id);

    const today = await customer.requests.create({ ...oneBedroom, houseSize: "single_items", pickup: { areaSlug: "embakasi" }, moveDate: nairobiToday() });
    expect(today.quoteWindowEndsAt!.getTime() - Date.now()).toBeLessThan(3600_000 + 5000);
    expect((await (await as(KITENGELA)).feed.list()).map((f) => f.id)).toContain(today.id);
    expect((await (await as(EASTLANDS)).feed.list()).map((f) => f.id)).not.toContain(today.id);
  });
});
