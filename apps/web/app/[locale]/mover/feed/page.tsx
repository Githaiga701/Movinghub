import { t, type Locale } from "@movinghub/i18n";
import { TRPCError } from "@trpc/server";
import { revalidatePath } from "next/cache";
import { signedInApi } from "@/lib/session";

const ksh = (n: number) => n.toLocaleString("en-KE");

export default async function Feed({ params }: PageProps<"/[locale]/mover/feed">) {
  const locale = (await params).locale as Locale;
  const path = `/${locale}/mover/feed`;
  const { api } = await signedInApi(locale, path);
  const feed = await api.feed.list().catch((e) => {
    if (e instanceof TRPCError && (e.code === "FORBIDDEN" || e.code === "NOT_FOUND")) return null;
    throw e;
  });
  if (!feed) return <main className="mx-auto max-w-xl p-4"><p>{t(locale, "feed.notApproved")}</p></main>;
  const [{ vehicles }, mine] = await Promise.all([api.mover.get(), api.quotes.mine()]);

  async function sendQuote(form: FormData) {
    "use server";
    const { api } = await signedInApi(locale, path);
    await api.quotes.create({
      requestId: String(form.get("requestId")),
      price: Number(form.get("price")),
      crewSize: Number(form.get("crew")),
      vehicleId: String(form.get("vehicleId") || "") || undefined,
      includes: String(form.get("includes") || "").split(",").map((s) => s.trim()).filter(Boolean),
      notes: String(form.get("notes") || ""),
    });
    revalidatePath(path);
  }

  async function withdraw(form: FormData) {
    "use server";
    const { api } = await signedInApi(locale, path);
    await api.quotes.withdraw({ id: String(form.get("quoteId")) });
    revalidatePath(path);
  }

  const field = "mt-1 block w-full rounded border border-stone-300 bg-white p-2";
  return (
    <main className="mx-auto max-w-xl space-y-4 p-4">
      <h1 className="text-2xl font-bold">{t(locale, "feed.title")}</h1>
      {feed.length === 0 && <p>{t(locale, "feed.none")}</p>}
      <ul className="space-y-4">
        {feed.map((r) => (
          <li key={r.id} className="space-y-2 rounded-lg bg-white p-4 shadow-sm">
            {r.direct && <p className="text-sm font-semibold text-emerald-800">{t(locale, "feed.direct")}</p>}
            <p className="font-semibold">{t(locale, `size.${r.houseSize}`)} · {r.moveDate} · {t(locale, `time.${(r.timeWindow ?? "flexible") as "flexible"}`)}</p>
            <p>{t(locale, "feed.route", { from: r.pickupArea, to: r.dropoffArea ?? "", km: r.distanceKm })}</p>
            <p className="text-sm">{t(locale, "feed.floors", { count: (r.pickupHasLift ? 0 : r.pickupFloor) + (r.dropoffHasLift ? 0 : r.dropoffFloor) })}{r.addons.length > 0 && <> · {r.addons.map((a) => t(locale, `addon.${a as "packing"}`)).join(", ")}</>}</p>
            {r.notes && <p className="text-sm italic">{r.notes}</p>}
            <p className="text-sm text-stone-600">{t(locale, "feed.guide", { low: ksh(r.estimateLow), high: ksh(r.estimateHigh) })}</p>
            <form action={sendQuote} className="grid grid-cols-2 gap-2">
              <input type="hidden" name="requestId" value={r.id} />
              <label>{t(locale, "feed.price")}<input name="price" type="number" min={500} step={100} required className={field} /></label>
              <label>{t(locale, "feed.crew")}<input name="crew" type="number" min={1} max={30} defaultValue={2} required className={field} /></label>
              <label className="col-span-2">{t(locale, "feed.vehicle")}
                <select name="vehicleId" className={field}>{vehicles.map((v) => <option key={v.id} value={v.id}>{v.regNumber} · {t(locale, `vehicle.${v.class}`)}</option>)}</select>
              </label>
              <label className="col-span-2">{t(locale, "feed.includes")}<input name="includes" maxLength={300} className={field} /></label>
              <label className="col-span-2">{t(locale, "feed.notes")}<textarea name="notes" maxLength={1000} className={field} /></label>
              <button className="col-span-2 rounded bg-emerald-700 p-2 font-semibold text-white">{t(locale, "feed.send")}</button>
            </form>
          </li>
        ))}
      </ul>
      {mine.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-lg font-semibold">{t(locale, "feed.myQuotes")}</h2>
          <ul className="space-y-1">
            {mine.map((q) => (
              <li key={q.id} className="flex items-center justify-between rounded bg-white p-2 text-sm shadow-sm">
                <span>{t(locale, `size.${q.houseSize}`)} · {q.moveDate} · KSh {ksh(q.price)} · {t(locale, `quote.status.${q.status}`)}</span>
                {["sent", "viewed", "shortlisted"].includes(q.status) && (
                  <form action={withdraw}><input type="hidden" name="quoteId" value={q.id} /><button className="underline">{t(locale, "feed.withdraw")}</button></form>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}
