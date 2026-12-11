"use client";

import { toKenyanE164 } from "@movinghub/core";
import { t, type Locale } from "@movinghub/i18n";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { browserSupabase } from "@/lib/supabase-browser";
import { api } from "@/lib/trpc-client";

export default function SignInPage() {
  // useSearchParams needs a Suspense boundary on a prerendered page.
  return <Suspense><SignIn /></Suspense>;
}

function SignIn() {
  const locale = useParams<{ locale: Locale }>().locale;
  const router = useRouter();
  const nextPath = useSearchParams().get("next");
  const [phone, setPhone] = useState("");
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const field = "mt-1 block w-full rounded border border-stone-300 bg-white p-2";

  async function sendCode(e: React.FormEvent) {
    e.preventDefault();
    const e164 = toKenyanE164(phone);
    if (!e164) return setError(t(locale, "signIn.badPhone"));
    setBusy(true);
    const { error } = await browserSupabase().auth.signInWithOtp({ phone: e164 });
    setBusy(false);
    if (error) return setError(t(locale, "signIn.failed"));
    setError(null);
    setSentTo(e164);
  }

  async function verify(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const { error } = await browserSupabase().auth.verifyOtp({ phone: sentTo!, token: code.trim(), type: "sms" });
    if (error) {
      setBusy(false);
      return setError(t(locale, "signIn.failed"));
    }
    await api.me.ensure.mutate();
    // Only same-site paths, so the link can't bounce users to another site.
    router.push(/^\/(?![\/\\])/.test(nextPath ?? "") ? nextPath! : `/${locale}/movers`);
  }

  return (
    <main className="mx-auto max-w-sm space-y-4 p-4">
      <h1 className="text-2xl font-bold">{t(locale, "signIn.title")}</h1>
      {!sentTo ? (
        <form onSubmit={sendCode} className="space-y-3">
          <label className="block">
            {t(locale, "signIn.phone")}
            <input className={field} type="tel" autoComplete="tel" inputMode="tel" placeholder="0712 345 678" value={phone} onChange={(e) => setPhone(e.target.value)} required />
          </label>
          <button disabled={busy} className="w-full rounded bg-emerald-700 p-2 font-semibold text-white disabled:opacity-50">{t(locale, "signIn.sendCode")}</button>
        </form>
      ) : (
        <form onSubmit={verify} className="space-y-3">
          <label className="block">
            {t(locale, "signIn.code", { phone: sentTo })}
            <input className={field} inputMode="numeric" autoComplete="one-time-code" pattern="\d{6}" maxLength={6} value={code} onChange={(e) => setCode(e.target.value)} required />
          </label>
          <button disabled={busy} className="w-full rounded bg-emerald-700 p-2 font-semibold text-white disabled:opacity-50">{t(locale, "signIn.verify")}</button>
        </form>
      )}
      {error && <p role="alert" className="text-red-700">{error}</p>}
    </main>
  );
}
