import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

export * from "./schema";
export const createDb = (url = process.env.DATABASE_URL!) => drizzle(postgres(url), { schema });
