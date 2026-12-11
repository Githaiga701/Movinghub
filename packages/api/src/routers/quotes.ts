import { canMoveQuote, checkQuote, vehicleFits, type QuoteStatus } from "@movinghub/core";
import { moveRequests, movers, quotes, requestEvents, users, vehicles } from "@movinghub/db";
import { createQuoteInput, idInput } from "@movinghub/validators";
import { TRPCError } from "@trpc/server";
import { and, asc, desc, eq, inArray, sql } from "drizzle-orm";
import { approvedMoverProcedure, moverProcedure, router, userProcedure } from "../trpc";
import { feedWhere } from "./feed";
import { moveStart, ownRequest } from "./requests";

const ACTIVE: QuoteStatus[] = ["sent", "viewed", "shortlisted"];
// shortcut: billing is off for the first months (docs/04); quoting is free until the billing slice adds plans and credits.
const BILLING_ENABLED = false;

export const quotesRouter = router({
  create: approvedMoverProcedure.input(createQuoteInput).mutation(async ({ ctx, input }) => {
    return ctx.db.transaction(async (tx) => {
      // Lock the request so two movers can't both take the 5th slot.
      const [request] = await tx.select().from(moveRequests)
        .where(and(eq(moveRequests.id, input.requestId), feedWhere(ctx.mover.id))).for("update");
      if (!request) throw new TRPCError({ code: "NOT_FOUND", message: "REQUEST_NOT_AVAILABLE" });
      const [counted] = await tx.select({ active: sql<number>`count(*)::int` }).from(quotes)
        .where(and(eq(quotes.requestId, request.id), inArray(quotes.status, ACTIVE)));
      const check = checkQuote({ requestStatus: request.status, activeQuotes: counted!.active, plan: "free", monthlyFreeRemaining: 0, creditBalance: 0, billingEnabled: BILLING_ENABLED });
      if (!check.ok) throw new TRPCError({ code: "CONFLICT", message: check.reason });
      if (input.vehicleId) {
        const [v] = await tx.select().from(vehicles).where(and(eq(vehicles.id, input.vehicleId), eq(vehicles.moverId, ctx.mover.id), eq(vehicles.active, true)));
        if (!v) throw new TRPCError({ code: "BAD_REQUEST", message: "UNKNOWN_VEHICLE" });
        if (!request.targetMoverId && !vehicleFits(v.class, request.recommendedVehicleClass)) throw new TRPCError({ code: "BAD_REQUEST", message: "VEHICLE_TOO_SMALL" });
      }
      const [quote] = await tx.insert(quotes).values({
        ...input,
        moverId: ctx.mover.id,
        validUntil: moveStart(request.moveDate),
      }).returning();
      await tx.insert(requestEvents).values({ requestId: request.id, type: "quote_sent", actorId: ctx.user.id, payload: { quoteId: quote!.id } });
      return quote!;
    });
  }),

  /** The mover's own quotes, newest first. */
  mine: moverProcedure.query(({ ctx }) =>
    ctx.db.select({ id: quotes.id, status: quotes.status, price: quotes.price, requestId: quotes.requestId, houseSize: moveRequests.houseSize, moveDate: moveRequests.moveDate, createdAt: quotes.createdAt })
      .from(quotes).innerJoin(moveRequests, eq(moveRequests.id, quotes.requestId))
      .where(eq(quotes.moverId, ctx.mover.id)).orderBy(desc(quotes.createdAt)).limit(50),
  ),

  withdraw: moverProcedure.input(idInput).mutation(async ({ ctx, input }) => {
    const [q] = await ctx.db.select().from(quotes).where(and(eq(quotes.id, input.id), eq(quotes.moverId, ctx.mover.id)));
    if (!q) throw new TRPCError({ code: "NOT_FOUND" });
    if (!canMoveQuote(q.status, "withdrawn")) throw new TRPCError({ code: "CONFLICT", message: "QUOTE_CLOSED" });
    await ctx.db.update(quotes).set({ status: "withdrawn", updatedAt: new Date() }).where(eq(quotes.id, q.id));
    return { status: "withdrawn" as const };
  }),

  /** The customer's quotes for one request, with mover cards. Opening them marks new quotes as viewed. */
  listForRequest: userProcedure.input(idInput).query(async ({ ctx, input }) => {
    const request = await ownRequest(ctx.db, ctx.user.id, input.id);
    await ctx.db.update(quotes).set({ status: "viewed", viewedAt: new Date(), updatedAt: new Date() })
      .where(and(eq(quotes.requestId, request.id), eq(quotes.status, "sent")));
    return ctx.db.select({
      id: quotes.id, status: quotes.status, price: quotes.price, crewSize: quotes.crewSize, includes: quotes.includes, notes: quotes.notes,
      validUntil: quotes.validUntil, vehicleClass: vehicles.class,
      mover: {
        slug: movers.slug, name: sql<string>`coalesce(${movers.businessName}, ${users.name}, '')`,
        ratingAvg: movers.ratingAvg, ratingCount: movers.ratingCount, hiresConfirmed: movers.hiresConfirmed, medianResponseMins: movers.medianResponseMins,
      },
    }).from(quotes)
      .innerJoin(movers, eq(movers.id, quotes.moverId))
      .innerJoin(users, eq(users.id, movers.userId))
      .leftJoin(vehicles, eq(vehicles.id, quotes.vehicleId))
      .where(and(eq(quotes.requestId, request.id), inArray(quotes.status, [...ACTIVE, "hired", "declined"])))
      .orderBy(asc(quotes.price));
  }),

  shortlist: userProcedure.input(idInput).mutation(({ ctx, input }) => customerSetsQuote(ctx, input.id, "shortlisted")),
  decline: userProcedure.input(idInput).mutation(({ ctx, input }) => customerSetsQuote(ctx, input.id, "declined")),
});

async function customerSetsQuote(ctx: { db: Parameters<typeof ownRequest>[0]; user: { id: string } }, quoteId: string, to: "shortlisted" | "declined") {
  const [q] = await ctx.db.select({ quote: quotes, customerId: moveRequests.customerId, requestStatus: moveRequests.status }).from(quotes)
    .innerJoin(moveRequests, eq(moveRequests.id, quotes.requestId)).where(eq(quotes.id, quoteId));
  if (!q || q.customerId !== ctx.user.id) throw new TRPCError({ code: "NOT_FOUND" });
  if (q.requestStatus !== "open" || !canMoveQuote(q.quote.status, to)) throw new TRPCError({ code: "CONFLICT", message: "QUOTE_CLOSED" });
  await ctx.db.update(quotes).set({ status: to, updatedAt: new Date() }).where(eq(quotes.id, quoteId));
  return { status: to };
}
