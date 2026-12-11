import { users } from "@movinghub/db";
import { meUpdateInput } from "@movinghub/validators";
import { TRPCError } from "@trpc/server";
import { eq } from "drizzle-orm";
import { authedProcedure, router, userProcedure } from "../trpc";

export const meRouter = router({
  /** Call after sign-in. Links the verified phone to an app user, creating one if needed. */
  ensure: authedProcedure.mutation(async ({ ctx }) => {
    // The phone was verified by OTP, so it is safe to link an existing row with that phone (e.g. a seeded mover).
    const [user] = await ctx.db
      .insert(users)
      .values({ authUserId: ctx.authUser.id, phone: ctx.authUser.phone })
      .onConflictDoUpdate({ target: users.phone, set: { authUserId: ctx.authUser.id, updatedAt: new Date() } })
      .returning();
    if (user!.isBanned) throw new TRPCError({ code: "FORBIDDEN" });
    return user!;
  }),
  get: userProcedure.query(({ ctx }) => ctx.user),
  update: userProcedure.input(meUpdateInput).mutation(async ({ ctx, input }) => {
    const [user] = await ctx.db.update(users).set({ ...input, updatedAt: new Date() }).where(eq(users.id, ctx.user.id)).returning();
    return user!;
  }),
});
