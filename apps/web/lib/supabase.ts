import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import type { AuthUser } from "@movinghub/api";
import { cookies } from "next/headers";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

/**
 * The signed-in Supabase user, verified with Supabase Auth. Accepts a Bearer token
 * (the Expo app later) or the web session cookie.
 */
export async function getAuthUser(req?: Request): Promise<AuthUser | null> {
  const bearer = req?.headers.get("authorization")?.match(/^Bearer (.+)$/)?.[1];
  const jar = await cookies();
  const supabase = bearer
    ? createClient(url, key, { auth: { persistSession: false } })
    : createServerClient(url, key, {
        cookies: {
          getAll: () => jar.getAll(),
          // Server components can't set cookies; the browser client refreshes the session itself.
          setAll: (all) => { try { all.forEach((c) => jar.set(c.name, c.value, c.options)); } catch {} },
        },
      });
  const { data } = await supabase.auth.getUser(bearer);
  return data.user?.phone ? { id: data.user.id, phone: `+${data.user.phone.replace(/^\+/, "")}` } : null;
}
