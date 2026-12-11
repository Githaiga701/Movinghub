import "server-only";
import { TRPCError } from "@trpc/server";
import { notFound, redirect } from "next/navigation";
import { serverApi } from "@/lib/api";

/** Server-side API caller for admin pages. Signed-out → sign-in; not ops → 404, so the console isn't advertised. */
export async function adminApi(locale: string) {
  const api = await serverApi();
  try {
    const me = await api.me.get();
    if (me.role !== "admin" && me.role !== "ops") notFound();
  } catch (e) {
    if (e instanceof TRPCError) redirect(`/${locale}/sign-in?next=/${locale}/admin`);
    throw e;
  }
  return api;
}
