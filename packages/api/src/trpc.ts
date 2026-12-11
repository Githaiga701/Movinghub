import { movers, users, type createDb } from "@movinghub/db";
import type { Storage } from "./storage";
import { initTRPC, TRPCError } from "@trpc/server";
import { eq } from "drizzle-orm";

export type Db = ReturnType<typeof createDb>;
/** The Supabase Auth user, already verified by the caller (web route or test). */
export type AuthUser = { id: string; phone: string };
export type Context = { db: Db; authUser: AuthUser | null; storage: Storage };

const t = initTRPC.context<Context>().create();

export const router = t.router;
export const createCallerFactory = t.createCallerFactory;
export const publicProcedure = t.procedure;

/** Signed in with Supabase Auth; the app user row may not exist yet (see me.ensure). */
export const authedProcedure = t.procedure.use(({ ctx, next }) => {
  if (!ctx.authUser) throw new TRPCError({ code: "UNAUTHORIZED" });
  return next({ ctx: { ...ctx, authUser: ctx.authUser } });
});

/** Signed in, with an app user row, and not banned. */
export const userProcedure = authedProcedure.use(async ({ ctx, next }) => {
  const [user] = await ctx.db.select().from(users).where(eq(users.authUserId, ctx.authUser.id));
  if (!user) throw new TRPCError({ code: "PRECONDITION_FAILED", message: "CALL_ME_ENSURE" });
  if (user.isBanned) throw new TRPCError({ code: "FORBIDDEN" });
  return next({ ctx: { ...ctx, user } });
});

/** The signed-in user's own mover account. */
export const moverProcedure = userProcedure.use(async ({ ctx, next }) => {
  const [mover] = await ctx.db.select().from(movers).where(eq(movers.userId, ctx.user.id));
  if (!mover) throw new TRPCError({ code: "NOT_FOUND", message: "NOT_A_MOVER" });
  if (mover.status === "banned") throw new TRPCError({ code: "FORBIDDEN" });
  return next({ ctx: { ...ctx, mover } });
});

export const adminProcedure = userProcedure.use(({ ctx, next }) => {
  if (ctx.user.role !== "admin" && ctx.user.role !== "ops") throw new TRPCError({ code: "FORBIDDEN" });
  return next();
});

/** An approved mover: the only kind that can see the feed and quote. */
export const approvedMoverProcedure = moverProcedure.use(({ ctx, next }) => {
  if (ctx.mover.status !== "approved") throw new TRPCError({ code: "FORBIDDEN", message: "MOVER_NOT_APPROVED" });
  return next();
});
