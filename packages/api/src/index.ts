import { adminRouter } from "./routers/admin";
import { directoryRouter } from "./routers/directory";
import { meRouter } from "./routers/me";
import { moverRouter } from "./routers/mover";
import { pricingRouter } from "./routers/pricing";
import { createCallerFactory, router } from "./trpc";

export const appRouter = router({ me: meRouter, pricing: pricingRouter, directory: directoryRouter, mover: moverRouter, admin: adminRouter });
export type AppRouter = typeof appRouter;
export const createCaller = createCallerFactory(appRouter);
export type { AuthUser, Context } from "./trpc";
export type { Storage } from "./storage";
export { handleSendSmsHook } from "./sms-hook";
