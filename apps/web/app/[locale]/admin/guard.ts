import "server-only";
import { notFound } from "next/navigation";
import { signedInApi } from "@/lib/session";

/** Server-side API caller for admin pages. Signed-out → sign-in; not ops → 404, so the console isn't advertised. */
export async function adminApi(locale: string) {
  const { api, me } = await signedInApi(locale, `/${locale}/admin`);
  if (me.role !== "admin" && me.role !== "ops") notFound();
  return api;
}
