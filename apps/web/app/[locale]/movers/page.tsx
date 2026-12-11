import { VEHICLE_CLASSES, type VehicleClass } from "@movinghub/core";
import { t, type Locale } from "@movinghub/i18n";
import Link from "next/link";
import { publicApi } from "@/lib/api";
import { MoverCard } from "./mover-card";

export default async function Movers({ params, searchParams }: PageProps<"/[locale]/movers">) {
  const locale = (await params).locale as Locale;
  const sp = await searchParams;
  const area = typeof sp.area === "string" && sp.area ? sp.area : undefined;
  const vehicleClass = VEHICLE_CLASSES.includes(sp.vehicle as VehicleClass) ? (sp.vehicle as VehicleClass) : undefined;
  const cursor = Math.max(0, Number(sp.cursor) || 0);

  const [areas, result] = await Promise.all([
    publicApi.directory.areas(),
    publicApi.directory.search({ area, vehicleClass, cursor }),
  ]);
  const areaName = areas.find((a) => a.slug === area)?.name;
  const next = new URLSearchParams({ ...(area && { area }), ...(vehicleClass && { vehicle: vehicleClass }), cursor: String(result.nextCursor) });
  const field = "rounded border border-stone-300 bg-white p-2";

  return (
    <main className="mx-auto max-w-xl space-y-4 p-4">
      <h1 className="text-2xl font-bold">{areaName ? t(locale, "movers.inArea", { area: areaName }) : t(locale, "movers.title")}</h1>
      <form className="flex flex-wrap gap-2">
        <select name="area" defaultValue={area ?? ""} className={field} aria-label={t(locale, "profile.areas")}>
          <option value="">{t(locale, "movers.allAreas")}</option>
          {areas.map((a) => <option key={a.slug} value={a.slug}>{a.name} ({a.movers})</option>)}
        </select>
        <select name="vehicle" defaultValue={vehicleClass ?? ""} className={field} aria-label={t(locale, "profile.vehicles")}>
          <option value="">{t(locale, "movers.anyVehicle")}</option>
          {VEHICLE_CLASSES.map((v) => <option key={v} value={v}>{t(locale, `vehicle.${v}`)}</option>)}
        </select>
        <button className="rounded bg-emerald-700 px-4 py-2 font-semibold text-white">{t(locale, "movers.filter")}</button>
      </form>
      {result.movers.length === 0 && <p>{t(locale, "movers.none")}</p>}
      <ul className="space-y-3">
        {result.movers.map((m) => <li key={m.slug}><MoverCard mover={m} locale={locale} /></li>)}
      </ul>
      {result.nextCursor !== null && <Link className="underline" href={`?${next}`}>{t(locale, "movers.more")}</Link>}
    </main>
  );
}
