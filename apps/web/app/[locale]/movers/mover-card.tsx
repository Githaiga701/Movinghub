import { t, type Locale, type MessageKey } from "@movinghub/i18n";
import Link from "next/link";

type Mover = { slug: string; name: string; ratingAvg: number; ratingCount: number; hiresConfirmed: number; medianResponseMins: number | null; vehicleClasses: string[] };

export function MoverCard({ mover: m, locale }: { mover: Mover; locale: Locale }) {
  return (
    <Link href={`/${locale}/movers/${m.slug}`} className="block rounded-lg bg-white p-4 shadow-sm hover:shadow">
      <h2 className="text-lg font-semibold">{m.name}</h2>
      <p>{m.ratingCount ? t(locale, "movers.rating", { rating: m.ratingAvg.toFixed(1), count: m.ratingCount }) : t(locale, "movers.new")}</p>
      <p className="text-sm text-stone-600">
        {t(locale, "movers.hires", { count: m.hiresConfirmed })}
        {m.medianResponseMins !== null && <> · {t(locale, "movers.responds", { mins: m.medianResponseMins })}</>}
      </p>
      <p className="text-sm">{m.vehicleClasses.map((v) => t(locale, `vehicle.${v}` as MessageKey)).join(", ")}</p>
    </Link>
  );
}
