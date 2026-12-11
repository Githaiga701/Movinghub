import { t, type Locale } from "@movinghub/i18n";
import Link from "next/link";
import { adminApi } from "./guard";

export default async function AdminQueue({ params }: PageProps<"/[locale]/admin">) {
  const locale = (await params).locale as Locale;
  const api = await adminApi(locale);
  const queue = await api.admin.movers.queue();
  return (
    <main className="mx-auto max-w-2xl space-y-4 p-4">
      <h1 className="text-2xl font-bold">{t(locale, "admin.queue")}</h1>
      {queue.length === 0 && <p>{t(locale, "admin.empty")}</p>}
      <ul className="space-y-2">
        {queue.map((m) => (
          <li key={m.id} className="flex justify-between rounded bg-white p-3 shadow-sm">
            <span>{m.name ?? m.person} · {m.type} · {m.phone} · {m.submittedAt.toISOString().slice(0, 10)}</span>
            <Link className="underline" href={`/${locale}/admin/movers/${m.id}`}>{t(locale, "admin.open")}</Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
