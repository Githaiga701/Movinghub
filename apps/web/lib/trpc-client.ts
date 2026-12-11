import type { AppRouter } from "@movinghub/api";
import { createTRPCClient, httpBatchLink } from "@trpc/client";

export const api = createTRPCClient<AppRouter>({ links: [httpBatchLink({ url: "/api/trpc" })] });
