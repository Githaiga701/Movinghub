import { MAX_QUOTES_PER_REQUEST } from "@movinghub/core";
import { moveRequests, movers, moverServiceAreas, quotes, serviceAreas, vehicles } from "@movinghub/db";
import { idInput } from "@movinghub/validators";
import { TRPCError } from "@trpc/server";
import { and, asc, eq, sql, type SQL } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { approvedMoverProcedure, router, type Db } from "../trpc";

/**
 * Open requests this mover may quote on (docs/05 matching rules): window still open, fewer than 5 quotes,
 * not already quoted by them, and either sent to them from the directory, or in one of their areas with a
 * vehicle big enough (and same-day only for movers who accept same-day).
 */
// Written out in full: drizzle leaves columns unqualified in single-table queries, and a bare "id" inside
// the subqueries below would bind to the subquery's own table.
export const REQUEST_ID = sql.raw(`"move_requests"."id"`);

export function feedWhere(moverId: string): SQL {
  return sql`${moveRequests.status} = 'open'
    and ${moveRequests.quoteWindowEndsAt} > now()
    and (select count(*) from ${quotes} q where q.request_id = ${REQUEST_ID} and q.status not in ('withdrawn', 'expired')) < ${MAX_QUOTES_PER_REQUEST}
    and not exists (select 1 from ${quotes} q where q.request_id = ${REQUEST_ID} and q.mover_id = ${moverId})
    and (${moveRequests.targetMoverId} = ${moverId} or (
      ${moveRequests.targetMoverId} is null
      and exists (select 1 from ${moverServiceAreas} a where a.mover_id = ${moverId} and a.area_id = ${moveRequests.pickupAreaId})
      and exists (select 1 from ${vehicles} v where v.mover_id = ${moverId} and v.active and v.class >= ${moveRequests.recommendedVehicleClass})
      and (${moveRequests.moveDate} > (now() at time zone 'Africa/Nairobi')::date
           or (select m.accepts_same_day from ${movers} m where m.id = ${moverId}))
    ))`;
}

const pickupArea = alias(serviceAreas, "pickup_area");
const dropoffArea = alias(serviceAreas, "dropoff_area");
const latLng = (p: { x: number; y: number }) => ({ lat: p.y, lng: p.x });

// What a mover sees before the customer shares anything: area names and ~500 m points, never the customer,
// exact points or landmarks (core.requestForMover rules).
const feedFields = {
  id: moveRequests.id,
  houseSize: moveRequests.houseSize,
  moveDate: moveRequests.moveDate,
  timeWindow: moveRequests.timeWindow,
  pickupArea: pickupArea.name,
  pickupPoint: moveRequests.pickupPointFuzzed,
  pickupFloor: moveRequests.pickupFloor,
  pickupHasLift: moveRequests.pickupHasLift,
  dropoffArea: dropoffArea.name,
  dropoffPoint: moveRequests.dropoffPointFuzzed,
  dropoffFloor: moveRequests.dropoffFloor,
  dropoffHasLift: moveRequests.dropoffHasLift,
  distanceKm: moveRequests.distanceKm,
  addons: moveRequests.addons,
  notes: moveRequests.notes,
  estimateLow: moveRequests.estimateLow,
  estimateHigh: moveRequests.estimateHigh,
  recommendedVehicleClass: moveRequests.recommendedVehicleClass,
  quoteWindowEndsAt: moveRequests.quoteWindowEndsAt,
  direct: sql<boolean>`${moveRequests.targetMoverId} is not null`,
};

export async function feedFor(db: Db, moverId: string, where?: SQL) {
  const rows = await db.select(feedFields).from(moveRequests)
    .innerJoin(pickupArea, eq(pickupArea.id, moveRequests.pickupAreaId))
    .leftJoin(dropoffArea, eq(dropoffArea.id, moveRequests.dropoffAreaId))
    .where(and(feedWhere(moverId), where))
    .orderBy(asc(moveRequests.quoteWindowEndsAt))
    .limit(50);
  return rows.map((r) => ({ ...r, pickupPoint: latLng(r.pickupPoint), dropoffPoint: latLng(r.dropoffPoint) }));
}

export const feedRouter = router({
  list: approvedMoverProcedure.query(({ ctx }) => feedFor(ctx.db, ctx.mover.id)),
  get: approvedMoverProcedure.input(idInput).query(async ({ ctx, input }) => {
    const [r] = await feedFor(ctx.db, ctx.mover.id, eq(moveRequests.id, input.id));
    if (!r) throw new TRPCError({ code: "NOT_FOUND" });
    return r;
  }),
});
