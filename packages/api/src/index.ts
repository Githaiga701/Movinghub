import { directoryRouter } from "./routers/directory";
import { meRouter } from "./routers/me";
import { pricingRouter } from "./routers/pricing";
import { createCallerFactory, router } from "./trpc";

export const appRouter = router({ me: meRouter, pricing: pricingRouter, directory: directoryRouter });
export type AppRouter = typeof appRouter;
export const createCaller = createCallerFactory(appRouter);
export type { AuthUser, Context } from "./trpc";
export { handleSendSmsHook } from "./sms-hook";
