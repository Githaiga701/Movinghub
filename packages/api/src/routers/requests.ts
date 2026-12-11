import { canMoveRequest, estimate, nairobiToday, fuzzPoint, quoteWindowEndsAt, roadDistanceKm } from "@movinghub/core";
import { moveRequests, movers, quotes, requestEvents, serviceAreas } from "@movinghub/db";
import { createRequestInput, idInput } from "@movinghub/validators";
import { TRPCError } from "@trpc/server";
import { and, desc, eq, inArray, sql } from "drizzle-orm";
import { router, userProcedure, type Db } from "../trpc";
import { REQUEST_ID } from "./feed";

// Moves are priced and windowed from 9 am Nairobi time on the move date.
export const moveStart = (date: string) => new Date(`${date}T09:00:00+03:00`);
const pt = (p: { lat: number; lng: number }) => ({ x: p.lng, y: p.lat });

export async function ownRequest(db: Db, customerId: string, id: string) {
  const [r] = await db.select().from(moveRequests).where(and(eq(moveRequests.id, id), eq(moveRequests.customerId, customerId)));
  if (!r) throw new TRPCError({ code: "NOT_FOUND" });
  return r;
}

export const requestsRouter = router({
  create: userProcedure.input(createRequestInput).mutation(async ({ ctx, input }) => {
    const now = new Date();
    const moveAt = moveStart(input.moveDate);
    if (input.moveDate < nairobiToday(now)) throw new TRPCError({ code: "BAD_REQUEST", message: "DATE_IN_PAST" });

    const areas = await ctx.db.select({ id: serviceAreas.id, slug: serviceAreas.slug, center: serviceAreas.center })
      .from(serviceAreas).where(and(inArray(serviceAreas.slug, [input.pickup.areaSlug, input.dropoff.areaSlug]), eq(serviceAreas.active, true)));
    const area = (slug: string) => {
      const a = areas.find((x) => x.slug === slug);
      if (!a?.center) throw new TRPCError({ code: "BAD_REQUEST", message: "UNKNOWN_AREA" });
      return a;
    };
    const pickupArea = area(input.pickup.areaSlug);
    const dropoffArea = area(input.dropoff.areaSlug);
    const pickup = input.pickup.point ?? { lat: pickupArea.center!.y, lng: pickupArea.center!.x };
    const dropoff = input.dropoff.point ?? { lat: dropoffArea.center!.y, lng: dropoffArea.center!.x };

    let targetMoverId: string | undefined;
    if (input.targetMoverSlug) {
      const [m] = await ctx.db.select({ id: movers.id }).from(movers).where(and(eq(movers.slug, input.targetMoverSlug), eq(movers.status, "approved")));
      if (!m) throw new TRPCError({ code: "NOT_FOUND", message: "MOVER_NOT_FOUND" });
      targetMoverId = m.id;
    }

    const distanceKm = roadDistanceKm(pickup, dropoff);
    const floors = (input.pickup.hasLift ? 0 : input.pickup.floor) + (input.dropoff.hasLift ? 0 : input.dropoff.floor);
    const est = estimate({ houseSize: input.houseSize, distanceKm, floorsWithoutLift: floors, addons: input.addons, moveDate: moveAt });

    return ctx.db.transaction(async (tx) => {
      const [request] = await tx.insert(moveRequests).values({
        customerId: ctx.user.id,
        targetMoverId,
        status: "open",
        houseSize: input.houseSize,
        pickupAreaId: pickupArea.id,
        pickupPoint: pt(pickup),
        pickupPointFuzzed: pt(fuzzPoint(pickup)),
        pickupLandmark: input.pickup.landmark,
        pickupFloor: input.pickup.floor,
        pickupHasLift: input.pickup.hasLift,
        dropoffAreaId: dropoffArea.id,
        dropoffPoint: pt(dropoff),
        dropoffPointFuzzed: pt(fuzzPoint(dropoff)),
        dropoffLandmark: input.dropoff.landmark,
        dropoffFloor: input.dropoff.floor,
        dropoffHasLift: input.dropoff.hasLift,
        distanceKm,
        moveDate: input.moveDate,
        timeWindow: input.timeWindow,
        addons: input.addons,
        notes: input.notes,
        estimateLow: est.low,
        estimateHigh: est.high,
        pricingRuleVersion: est.ruleVersion,
        recommendedVehicleClass: est.recommendedVehicleClass,
        quoteWindowEndsAt: quoteWindowEndsAt(moveAt, now),
      }).returning();
      await tx.insert(requestEvents).values({ requestId: request!.id, type: "posted", actorId: ctx.user.id });
      // shortcut: movers find new requests in their feed; SMS alerts to the top 10 come with Inngest + Africa's Talking.
      return request!;
    });
  }),

  list: userProcedure.query(({ ctx }) =>
    ctx.db.select({
      id: moveRequests.id, status: moveRequests.status, houseSize: moveRequests.houseSize, moveDate: moveRequests.moveDate,
      estimateLow: moveRequests.estimateLow, estimateHigh: moveRequests.estimateHigh, quoteWindowEndsAt: moveRequests.quoteWindowEndsAt,
      quotes: sql<number>`(select count(*)::int from ${quotes} q where q.request_id = ${REQUEST_ID} and q.status not in ('withdrawn', 'expired'))`,
    }).from(moveRequests).where(eq(moveRequests.customerId, ctx.user.id)).orderBy(desc(moveRequests.createdAt)),
  ),

  get: userProcedure.input(idInput).query(({ ctx, input }) => ownRequest(ctx.db, ctx.user.id, input.id)),

  cancel: userProcedure.input(idInput).mutation(async ({ ctx, input }) => {
    const r = await ownRequest(ctx.db, ctx.user.id, input.id);
    if (!canMoveRequest(r.status, "cancelled")) throw new TRPCError({ code: "CONFLICT", message: "REQUEST_CLOSED" });
    await ctx.db.transaction(async (tx) => {
      await tx.update(moveRequests).set({ status: "cancelled", updatedAt: new Date() }).where(eq(moveRequests.id, r.id));
      await tx.update(quotes).set({ status: "expired", updatedAt: new Date() })
        .where(and(eq(quotes.requestId, r.id), inArray(quotes.status, ["sent", "viewed", "shortlisted"])));
      await tx.insert(requestEvents).values({ requestId: r.id, type: "cancelled", actorId: ctx.user.id });
    });
    return { status: "cancelled" as const };
  }),
});
