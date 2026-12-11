import { estimate } from "@movinghub/core";
import { estimateInput } from "@movinghub/validators";
import { publicProcedure, router } from "../trpc";

export const pricingRouter = router({
  // shortcut: uses the built-in v1 rules; read the active pricing_rules row once ops can edit prices.
  estimate: publicProcedure.input(estimateInput).query(({ input }) => estimate(input)),
});
