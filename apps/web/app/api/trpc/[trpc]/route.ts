import { appRouter } from "@movinghub/api";
import { fetchRequestHandler } from "@trpc/server/adapters/fetch";
import { db } from "@/lib/api";
import { storage } from "@/lib/storage";
import { getAuthUser } from "@/lib/supabase";

const handler = (req: Request) =>
  fetchRequestHandler({
    endpoint: "/api/trpc",
    req,
    router: appRouter,
    createContext: async () => ({ db, authUser: await getAuthUser(req), storage }),
  });

export { handler as GET, handler as POST };
