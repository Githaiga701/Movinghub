import { movers, moverServiceAreas, serviceAreas, users, vehicles } from "@movinghub/db";
import { directorySearchInput, slugInput } from "@movinghub/validators";
import { TRPCError } from "@trpc/server";
import { and, asc, count, desc, eq, exists, sql } from "drizzle-orm";
import { publicProcedure, router } from "../trpc";

// Only approved movers whose account isn't banned are public.
const listed = and(eq(movers.status, "approved"), eq(users.isBanned, false));

// Bayesian rating (prior 4.5, weight 5), same as core.bayesianRating, so ranking happens in SQL.
const score = sql<number>`(4.5 * 5 + ${movers.ratingAvg} * ${movers.ratingCount}) / (5 + ${movers.ratingCount})`;

// Public card fields only: never phone, user id or exact location.
const card = {
  slug: movers.slug,
  name: sql<string>`coalesce(${movers.businessName}, ${users.name}, '')`,
  type: movers.type,
  ratingAvg: movers.ratingAvg,
  ratingCount: movers.ratingCount,
  hiresConfirmed: movers.hiresConfirmed,
  medianResponseMins: movers.medianResponseMins,
  vehicleClasses: sql<string[]>`coalesce((select array_agg(distinct v.class::text) from ${vehicles} v where v.mover_id = ${movers.id} and v.active), '{}')`,
};

export const directoryRouter = router({
  search: publicProcedure.input(directorySearchInput).query(async ({ ctx, input }) => {
    const db = ctx.db;
    const rows = await db
      .select(card)
      .from(movers)
      .innerJoin(users, eq(users.id, movers.userId))
      .where(and(
        listed,
        input.area
          ? exists(db.select().from(moverServiceAreas).innerJoin(serviceAreas, eq(serviceAreas.id, moverServiceAreas.areaId))
              .where(and(eq(moverServiceAreas.moverId, movers.id), eq(serviceAreas.slug, input.area))))
          : undefined,
        input.vehicleClass
          ? exists(db.select().from(vehicles).where(and(eq(vehicles.moverId, movers.id), eq(vehicles.active, true), eq(vehicles.class, input.vehicleClass))))
          : undefined,
      ))
      .orderBy(desc(score), asc(movers.slug))
      .limit(input.limit + 1)
      .offset(input.cursor);
    const more = rows.length > input.limit;
    return { movers: rows.slice(0, input.limit), nextCursor: more ? input.cursor + input.limit : null };
  }),

  mover: publicProcedure.input(slugInput).query(async ({ ctx, input }) => {
    const [mover] = await ctx.db
      .select({ ...card, id: movers.id, bio: movers.bio, mpesaRegisteredName: movers.mpesaRegisteredName, approvedAt: movers.approvedAt })
      .from(movers)
      .innerJoin(users, eq(users.id, movers.userId))
      .where(and(listed, eq(movers.slug, input.slug)));
    if (!mover) throw new TRPCError({ code: "NOT_FOUND" });
    const { id, ...profile } = mover;
    const [fleet, areas] = await Promise.all([
      ctx.db.select({ class: vehicles.class, capacityKg: vehicles.capacityKg, photos: vehicles.photos })
        .from(vehicles).where(and(eq(vehicles.moverId, id), eq(vehicles.active, true))),
      ctx.db.select({ name: serviceAreas.name, slug: serviceAreas.slug })
        .from(moverServiceAreas).innerJoin(serviceAreas, eq(serviceAreas.id, moverServiceAreas.areaId))
        .where(eq(moverServiceAreas.moverId, id)).orderBy(asc(serviceAreas.name)),
    ]);
    return { ...profile, vehicles: fleet, areas };
  }),

  areas: publicProcedure.query(({ ctx }) =>
    ctx.db
      .select({ name: serviceAreas.name, slug: serviceAreas.slug, county: serviceAreas.county, center: serviceAreas.center, movers: count(movers.id) })
      .from(serviceAreas)
      .leftJoin(moverServiceAreas, eq(moverServiceAreas.areaId, serviceAreas.id))
      .leftJoin(movers, and(eq(movers.id, moverServiceAreas.moverId), eq(movers.status, "approved")))
      .where(eq(serviceAreas.active, true))
      .groupBy(serviceAreas.id)
      .orderBy(asc(serviceAreas.name)),
  ),
});
