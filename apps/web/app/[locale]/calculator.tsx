"use client";

import { ADDONS, estimate, HOUSE_SIZES, type Addon, type HouseSize } from "@movinghub/core";
import { t, type Locale } from "@movinghub/i18n";
import { useState } from "react";

// No date picked yet: price as a normal mid-month day. Avoids a server/client mismatch on the prerendered page.
const NO_DATE = new Date("2000-01-15T09:00:00+03:00");
const ksh = (n: number) => n.toLocaleString("en-KE");

export function Calculator({ locale }: { locale: Locale }) {
  const [houseSize, setHouseSize] = useState<HouseSize>("br1");
  const [distanceKm, setDistanceKm] = useState(10);
  const [floors, setFloors] = useState(0);
  const [date, setDate] = useState("");
  const [addons, setAddons] = useState<Addon[]>([]);

  const e = estimate({
    houseSize,
    distanceKm: Math.max(0, distanceKm || 0),
    floorsWithoutLift: Math.max(0, floors || 0),
    addons,
    moveDate: date ? new Date(`${date}T09:00:00+03:00`) : NO_DATE,
  });
  const field = "mt-1 block w-full rounded border border-stone-300 bg-white p-2";

  return (
    <section className="space-y-4 rounded-lg bg-white p-4 shadow-sm">
      <h2 className="text-xl font-semibold">{t(locale, "calc.title")}</h2>
      <label className="block">
        {t(locale, "calc.houseSize")}
        <select className={field} value={houseSize} onChange={(ev) => setHouseSize(ev.target.value as HouseSize)}>
          {HOUSE_SIZES.map((s) => <option key={s} value={s}>{t(locale, `size.${s}`)}</option>)}
        </select>
      </label>
      <label className="block">
        {t(locale, "calc.distance")}
        <input className={field} type="number" min={0} inputMode="numeric" value={distanceKm} onChange={(ev) => setDistanceKm(ev.target.valueAsNumber)} />
      </label>
      <label className="block">
        {t(locale, "calc.floors")}
        <input className={field} type="number" min={0} inputMode="numeric" value={floors} onChange={(ev) => setFloors(ev.target.valueAsNumber)} />
      </label>
      <label className="block">
        {t(locale, "calc.date")}
        <input className={field} type="date" value={date} onChange={(ev) => setDate(ev.target.value)} />
      </label>
      <fieldset>
        <legend>{t(locale, "calc.addons")}</legend>
        {ADDONS.map((a) => (
          <label key={a} className="mr-4 inline-flex items-center gap-1">
            <input
              type="checkbox"
              checked={addons.includes(a)}
              onChange={(ev) => setAddons(ev.target.checked ? [...addons, a] : addons.filter((x) => x !== a))}
            />
            {t(locale, `addon.${a}`)}
          </label>
        ))}
      </fieldset>
      <div aria-live="polite" className="rounded bg-emerald-50 p-3">
        <p className="text-lg font-semibold">{t(locale, "calc.result", { low: ksh(e.low), high: ksh(e.high) })}</p>
        <p>{t(locale, "calc.vehicle", { vehicle: t(locale, `vehicle.${e.recommendedVehicleClass}`) })}</p>
        <p className="text-sm text-stone-600">{t(locale, "calc.note")}</p>
      </div>
    </section>
  );
}
