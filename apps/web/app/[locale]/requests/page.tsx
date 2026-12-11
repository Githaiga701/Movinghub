import { t, type Locale } from "@movinghub/i18n";
import Link from "next/link";
import { signedInApi } from "@/lib/session";

export default async function MyRequests({ params }: PageProps<"/[locale]/requests">) {
  const locale = (await params).locale as Locale;
  const { api } = await signedInApi(locale, `/${locale}/requests`);
  const requests = await api.requests.list();
  return (
    <main className="mx-auto max-w-xl space-y-4 p-4">
      <h1 className="text-2xl font-bold">{t(locale, "req.list")}</h1>
      {requests.length === 0 && <p>{t(locale, "req.none")}</p>}
      <ul className="space-y-2">
        {requests.map((r) => (
          <li key={r.id}>
            <Link href={`/${locale}/requests/${r.id}`} className="block rounded bg-white p-3 shadow-sm hover:shadow">
              <p className="font-semibold">{t(locale, `size.${r.houseSize}`)} · {r.moveDate}</p>
              <p className="text-sm">{t(locale, `req.status.${r.status}`)} · {t(locale, "req.quotesCount", { count: r.quotes })}</p>
            </Link>
          </li>
        ))}
      </ul>
      <Link className="inline-block rounded bg-emerald-700 px-4 py-2 font-semibold text-white" href={`/${locale}/request/new`}>{t(locale, "nav.postMove")}</Link>
    </main>
  );
}
