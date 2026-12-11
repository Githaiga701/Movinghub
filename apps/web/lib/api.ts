import { createCaller } from "@movinghub/api";
import { createDb } from "@movinghub/db";
import { getAuthUser } from "./supabase";

// One pool per server process (and per hot reload in dev).
const g = globalThis as unknown as { db?: ReturnType<typeof createDb> };
export const db = (g.db ??= createDb());

/** Call API procedures directly from server components, as the signed-in user. */
export const serverApi = async () => createCaller({ db, authUser: await getAuthUser() });

/** For public pages: no session lookup. */
export const publicApi = createCaller({ db, authUser: null });
