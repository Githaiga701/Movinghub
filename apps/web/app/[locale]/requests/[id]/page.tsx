import { t, type Locale } from "@movinghub/i18n";
import { revalidatePath } from "next/cache";
import Link from "next/link";
import { signedInApi } from "@/lib/session";

const ksh = (n: number) => n.toLocaleString("en-KE");
const nairobiTime = (d: Date, locale: string) =>
  d.toLocaleString(locale === "sw" ? "sw-KE" : "en-KE", { timeZone: "Africa/Nairobi", weekday: "short", hour: "2-digit", minute: "2-digit" });

export default async function RequestDetail({ params }: PageProps<"/[locale]/requests/[id]">) {
  const { locale: l, id } = await params;
  const locale = l as Locale;
  const path = `/${locale}/requests/${id}`;
  const { api } = await signedInApi(locale, path);
  const [request, quotes] = await Promise.all([api.requests.get({ id }), api.quotes.listForRequest({ id })]);

  async function act(form: FormData) {
    "use server";
    const { api } = await signedInApi(locale, path);
    const quoteId = String(form.get("quoteId"));
    const action = form.get("action");
    if (action === "shortlist") await api.quotes.shortlist({ id: quoteId });
    else if (action === "decline") await api.quotes.decline({ id: quoteId });
    else if (action === "cancel") await api.requests.cancel({ id });
    revalidatePath(path);
  }

  return (
    <main className="mx-auto max-w-xl space-y-4 p-4">
      <h1 className="text-2xl font-bold">{t(locale, `size.${request.houseSize}`)} · {request.moveDate}</h1>
      <p>{t(locale, `req.status.${request.status}`)}{request.status === "open" && request.quoteWindowEndsAt && <> · {t(locale, "req.windowEnds", { time: nairobiTime(request.quoteWindowEndsAt, locale) })}</>}</p>
      <p className="rounded bg-emerald-50 p-2">{t(locale, "req.estimate", { low: ksh(request.estimateLow), high: ksh(request.estimateHigh) })}</p>

      {quotes.length === 0 && <p>{t(locale, "quote.none")}</p>}
      <ul className="space-y-3">
        {quotes.map((q) => (
          <li key={q.id} className="space-y-1 rounded-lg bg-white p-4 shadow-sm">
            <div className="flex justify-between">
              <Link className="font-semibold underline" href={`/${locale}/movers/${q.mover.slug}`}>{q.mover.name}</Link>
              <span className="text-sm">{t(locale, `quote.status.${q.status}`)}</span>
            </div>
            <p className="text-sm">{q.mover.ratingCount ? t(locale, "movers.rating", { rating: q.mover.ratingAvg.toFixed(1), count: q.mover.ratingCount }) : t(locale, "movers.new")} · {t(locale, "movers.hires", { count: q.mover.hiresConfirmed })}</p>
            <p className="text-lg font-semibold">{t(locale, "quote.offer", { price: ksh(q.price) })}</p>
            <p className="text-sm">{t(locale, "quote.crew", { count: q.crewSize })}{q.vehicleClass && <> · {t(locale, `vehicle.${q.vehicleClass}`)}</>}{q.includes.length > 0 && <> · {q.includes.join(", ")}</>}</p>
            {q.notes && <p className="text-sm italic">{q.notes}</p>}
            <p className="text-xs text-stone-500">{t(locale, "quote.offerNote")}</p>
            {request.status === "open" && (q.status === "viewed" || q.status === "sent" || q.status === "shortlisted") && (
              <form action={act} className="flex gap-2 pt-1">
                <input type="hidden" name="quoteId" value={q.id} />
                {q.status !== "shortlisted" && <button name="action" value="shortlist" className="rounded bg-emerald-700 px-3 py-1 text-white">{t(locale, "quote.shortlist")}</button>}
                <button name="action" value="decline" className="rounded border border-stone-400 px-3 py-1">{t(locale, "quote.decline")}</button>
              </form>
            )}
          </li>
        ))}
      </ul>
      {request.status === "open" && (
        <form action={act}><input type="hidden" name="quoteId" value="" /><button name="action" value="cancel" className="text-sm text-red-700 underline">{t(locale, "req.cancel")}</button></form>
      )}
    </main>
  );
}
