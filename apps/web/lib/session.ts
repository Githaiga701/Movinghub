import "server-only";
import { TRPCError } from "@trpc/server";
import { redirect } from "next/navigation";
import { serverApi } from "./api";

/** API caller for a signed-in page; anyone signed out (or not yet set up) goes to sign-in and back. */
export async function signedInApi(locale: string, nextPath: string) {
  const api = await serverApi();
  try {
    return { api, me: await api.me.get() };
  } catch (e) {
    if (e instanceof TRPCError && e.code !== "FORBIDDEN") redirect(`/${locale}/sign-in?next=${encodeURIComponent(nextPath)}`);
    throw e;
  }
}
