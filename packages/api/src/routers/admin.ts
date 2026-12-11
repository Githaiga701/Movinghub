import { canApprove, canMoveMover } from "@movinghub/core";
import { auditLog, blocklist, moverDocuments, movers, users } from "@movinghub/db";
import { idInput, reviewDocumentInput, setMoverStatusInput } from "@movinghub/validators";
import { TRPCError } from "@trpc/server";
import { asc, eq } from "drizzle-orm";
import { createHash } from "node:crypto";
import { adminProcedure, router } from "../trpc";
import { loadApplication } from "./mover";

const sha256 = (v: string) => createHash("sha256").update(v).digest("hex");

export const adminRouter = router({
  movers: router({
    queue: adminProcedure.query(({ ctx }) =>
      ctx.db.select({ id: movers.id, slug: movers.slug, type: movers.type, name: movers.businessName, person: users.name, phone: users.phone, submittedAt: movers.updatedAt })
        .from(movers).innerJoin(users, eq(users.id, movers.userId))
        .where(eq(movers.status, "under_review")).orderBy(asc(movers.updatedAt)),
    ),

    get: adminProcedure.input(idInput).query(async ({ ctx, input }) => {
      const [owner] = await ctx.db.select({ name: users.name, phone: users.phone }).from(movers)
        .innerJoin(users, eq(users.id, movers.userId)).where(eq(movers.id, input.id));
      if (!owner) throw new TRPCError({ code: "NOT_FOUND" });
      const app = await loadApplication(ctx.db, input.id);
      const docs = await Promise.all(app.docs.map(async (d) => ({ ...d, url: await ctx.storage.viewUrl(d.storagePath) })));
      return { ...app, docs, owner, canApprove: canApprove({ type: app.mover.type, docs: app.docs, vehicles: app.vehicles.length, areas: app.areas.length }) };
    }),

    setStatus: adminProcedure.input(setMoverStatusInput).mutation(async ({ ctx, input }) => {
      const [mover] = await ctx.db.select().from(movers).where(eq(movers.id, input.id));
      if (!mover) throw new TRPCError({ code: "NOT_FOUND" });
      if (!canMoveMover(mover.status, input.status)) throw new TRPCError({ code: "CONFLICT", message: "INVALID_STATUS_CHANGE" });
      if (input.status !== "approved" && !input.reason) throw new TRPCError({ code: "BAD_REQUEST", message: "REASON_REQUIRED" });
      if (input.status === "approved" && mover.status === "under_review") {
        const app = await loadApplication(ctx.db, mover.id);
        if (!canApprove({ type: mover.type, docs: app.docs, vehicles: app.vehicles.length, areas: app.areas.length }))
          throw new TRPCError({ code: "PRECONDITION_FAILED", message: "DOCUMENTS_NOT_APPROVED" });
      }
      await ctx.db.transaction(async (tx) => {
        await tx.update(movers).set({
          status: input.status,
          updatedAt: new Date(),
          ...(input.status === "approved" && { approvedAt: mover.approvedAt ?? new Date(), rejectionReason: null }),
          ...(input.status === "rejected" && { rejectionReason: input.reason }),
        }).where(eq(movers.id, mover.id));
        if (input.status === "banned") {
          const [owner] = await tx.update(users).set({ isBanned: true }).where(eq(users.id, mover.userId)).returning({ phone: users.phone });
          // Hashed so the blocklist doesn't keep raw phone numbers (docs/06).
          await tx.insert(blocklist).values({ kind: "phone", valueHash: sha256(owner!.phone), reason: input.reason! }).onConflictDoNothing();
        }
        await tx.insert(auditLog).values({ actorId: ctx.user.id, action: `mover.${input.status}`, subjectType: "mover", subjectId: mover.id, payload: { from: mover.status, reason: input.reason } });
      });
      return { status: input.status };
    }),
  }),

  documents: router({
    review: adminProcedure.input(reviewDocumentInput).mutation(async ({ ctx, input }) => {
      return ctx.db.transaction(async (tx) => {
        const [doc] = await tx.update(moverDocuments)
          .set({ status: input.decision, reviewedBy: ctx.user.id, reviewNote: input.note ?? null, updatedAt: new Date() })
          .where(eq(moverDocuments.id, input.id)).returning();
        if (!doc) throw new TRPCError({ code: "NOT_FOUND" });
        await tx.insert(auditLog).values({ actorId: ctx.user.id, action: `document.${input.decision}`, subjectType: "mover_document", subjectId: doc.id, payload: { note: input.note } });
        return doc;
      });
    }),
  }),
});
