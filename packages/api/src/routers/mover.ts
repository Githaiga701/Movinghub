import { canMoveMover, canSubmit, missingForSubmit, slugify } from "@movinghub/core";
import { moverDocuments, movers, moverServiceAreas, serviceAreas, users, vehicles } from "@movinghub/db";
import { addDocumentInput, addVehicleInput, docTypeInput, moverApplyInput, moverUpdateInput, setAreasInput } from "@movinghub/validators";
import { TRPCError } from "@trpc/server";
import { and, asc, eq, inArray, like } from "drizzle-orm";
import { moverProcedure, router, userProcedure, type Db } from "../trpc";

/** Everything the mover sees about their own application, plus what's still missing. */
export async function loadApplication(db: Db, moverId: string) {
  const [mover] = await db.select().from(movers).where(eq(movers.id, moverId));
  const [docs, fleet, areas] = await Promise.all([
    db.select().from(moverDocuments).where(eq(moverDocuments.moverId, moverId)).orderBy(asc(moverDocuments.createdAt)),
    db.select().from(vehicles).where(eq(vehicles.moverId, moverId)).orderBy(asc(vehicles.createdAt)),
    db.select({ name: serviceAreas.name, slug: serviceAreas.slug }).from(moverServiceAreas)
      .innerJoin(serviceAreas, eq(serviceAreas.id, moverServiceAreas.areaId)).where(eq(moverServiceAreas.moverId, moverId)),
  ]);
  const app = { type: mover!.type, docs, vehicles: fleet.length, areas: areas.length };
  return { mover: mover!, docs, vehicles: fleet, areas, missing: missingForSubmit(app), canSubmit: canSubmit(app) };
}

const isUniqueViolation = (e: unknown) => (e as { cause?: { code?: string } })?.cause?.code === "23505";

export const moverRouter = router({
  // Named "create": tRPC reserves "apply".
  create: userProcedure.input(moverApplyInput).mutation(async ({ ctx, input }) => {
    const base = slugify(input.name) || "mover";
    return ctx.db.transaction(async (tx) => {
      const [existing] = await tx.select({ id: movers.id }).from(movers).where(eq(movers.userId, ctx.user.id));
      if (existing) throw new TRPCError({ code: "CONFLICT", message: "ALREADY_APPLIED" });
      const taken = new Set((await tx.select({ slug: movers.slug }).from(movers).where(like(movers.slug, `${base}%`))).map((r) => r.slug));
      let slug = base;
      for (let i = 2; taken.has(slug); i++) slug = `${base}-${i}`;
      const [mover] = await tx.insert(movers).values({
        userId: ctx.user.id,
        type: input.type,
        businessName: input.type === "company" ? input.name : null,
        slug,
        bio: input.bio,
        kraPin: input.kraPin,
        acceptsSameDay: input.acceptsSameDay,
      }).returning();
      if (input.type === "individual" && !ctx.user.name) await tx.update(users).set({ name: input.name }).where(eq(users.id, ctx.user.id));
      if (ctx.user.role === "customer") await tx.update(users).set({ role: "mover" }).where(eq(users.id, ctx.user.id));
      return mover!;
    });
  }),

  get: moverProcedure.query(({ ctx }) => loadApplication(ctx.db, ctx.mover.id)),

  update: moverProcedure.input(moverUpdateInput).mutation(async ({ ctx, input }) => {
    await ctx.db.update(movers).set({ ...input, updatedAt: new Date() }).where(eq(movers.id, ctx.mover.id));
    return loadApplication(ctx.db, ctx.mover.id);
  }),

  setAreas: moverProcedure.input(setAreasInput).mutation(async ({ ctx, input }) => {
    const areas = await ctx.db.select({ id: serviceAreas.id }).from(serviceAreas)
      .where(and(inArray(serviceAreas.slug, input.areaSlugs), eq(serviceAreas.active, true)));
    if (areas.length !== new Set(input.areaSlugs).size) throw new TRPCError({ code: "BAD_REQUEST", message: "UNKNOWN_AREA" });
    await ctx.db.transaction(async (tx) => {
      await tx.delete(moverServiceAreas).where(eq(moverServiceAreas.moverId, ctx.mover.id));
      await tx.insert(moverServiceAreas).values(areas.map((a) => ({ moverId: ctx.mover.id, areaId: a.id })));
    });
    return loadApplication(ctx.db, ctx.mover.id);
  }),

  addVehicle: moverProcedure.input(addVehicleInput).mutation(async ({ ctx, input }) => {
    try {
      await ctx.db.insert(vehicles).values({ ...input, moverId: ctx.mover.id });
    } catch (e) {
      if (isUniqueViolation(e)) throw new TRPCError({ code: "CONFLICT", message: "VEHICLE_ALREADY_REGISTERED" });
      throw e;
    }
    return loadApplication(ctx.db, ctx.mover.id);
  }),

  /** A one-time upload link into the private documents bucket, under this mover's folder. */
  docUploadUrl: moverProcedure.input(docTypeInput).mutation(({ ctx, input }) =>
    ctx.storage.uploadUrl(`${ctx.mover.id}/${input.type}-${crypto.randomUUID()}`)),

  addDocument: moverProcedure.input(addDocumentInput).mutation(async ({ ctx, input }) => {
    // Only files in this mover's own folder: stops a mover claiming someone else's upload.
    if (!input.path.startsWith(`${ctx.mover.id}/`) || input.path.includes("..")) throw new TRPCError({ code: "FORBIDDEN" });
    await ctx.db.insert(moverDocuments).values({ moverId: ctx.mover.id, type: input.type, storagePath: input.path, expiresAt: input.expiresAt });
    return loadApplication(ctx.db, ctx.mover.id);
  }),

  /** Send the application to ops once nothing is missing. */
  submit: moverProcedure.mutation(async ({ ctx }) => {
    const app = await loadApplication(ctx.db, ctx.mover.id);
    if (!app.canSubmit) throw new TRPCError({ code: "PRECONDITION_FAILED", message: "APPLICATION_INCOMPLETE" });
    if (!canMoveMover(ctx.mover.status, "under_review")) throw new TRPCError({ code: "CONFLICT", message: "CANNOT_SUBMIT" });
    await ctx.db.update(movers).set({ status: "under_review", rejectionReason: null, updatedAt: new Date() }).where(eq(movers.id, ctx.mover.id));
    return loadApplication(ctx.db, ctx.mover.id);
  }),
});
