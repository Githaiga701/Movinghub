import { t, type Locale } from "@movinghub/i18n";
import { TRPCError } from "@trpc/server";
import Link from "next/link";
import { notFound } from "next/navigation";
import { publicApi } from "@/lib/api";

const getMover = (slug: string) =>
  publicApi.directory.mover({ slug }).catch((e) => {
    if (e instanceof TRPCError && e.code === "NOT_FOUND") notFound();
    throw e;
  });

export async function generateMetadata({ params }: PageProps<"/[locale]/movers/[slug]">) {
  const m = await getMover((await params).slug);
  return { title: `${m.name} | MovingHub`, description: m.bio };
}

export default async function MoverProfile({ params }: PageProps<"/[locale]/movers/[slug]">) {
  const { locale: l, slug } = await params;
  const locale = l as Locale;
  const m = await getMover(slug);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "MovingCompany",
    name: m.name,
    description: m.bio,
    areaServed: m.areas.map((a) => a.name),
    ...(m.ratingCount > 0 && { aggregateRating: { "@type": "AggregateRating", ratingValue: m.ratingAvg, reviewCount: m.ratingCount } }),
  };

  return (
    <main className="mx-auto max-w-xl space-y-4 p-4">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <h1 className="text-2xl font-bold">{m.name}</h1>
      <p className="text-sm text-stone-600">{t(locale, m.type === "company" ? "profile.company" : "profile.individual")} · {t(locale, "movers.verified")}</p>
      <p>{m.ratingCount ? t(locale, "movers.rating", { rating: m.ratingAvg.toFixed(1), count: m.ratingCount }) : t(locale, "movers.new")} · {t(locale, "movers.hires", { count: m.hiresConfirmed })}</p>
      <p>{m.bio}</p>
      <Link href={`/${locale}/request/new?mover=${m.slug}`} className="inline-block rounded bg-emerald-700 px-4 py-2 font-semibold text-white">{t(locale, "profile.requestQuote")}</Link>
      {m.mpesaRegisteredName && (
        <div className="rounded bg-amber-50 p-3 text-sm">
          <p className="font-semibold">{t(locale, "profile.mpesa", { name: m.mpesaRegisteredName })}</p>
          <p>{t(locale, "profile.mpesaHint")}</p>
        </div>
      )}
      <section>
        <h2 className="font-semibold">{t(locale, "profile.vehicles")}</h2>
        <ul className="list-inside list-disc">{m.vehicles.map((v, i) => <li key={i}>{t(locale, `vehicle.${v.class}`)}</li>)}</ul>
      </section>
      <section>
        <h2 className="font-semibold">{t(locale, "profile.areas")}</h2>
        <p>{m.areas.map((a) => a.name).join(", ")}</p>
      </section>
    </main>
  );
}
