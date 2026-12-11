"use client";

import type { AppRouter } from "@movinghub/api";
import { ADDONS, estimate, HOUSE_SIZES, nairobiToday, roadDistanceKm, type Addon, type HouseSize } from "@movinghub/core";
import { t, type Locale } from "@movinghub/i18n";
import { TRPCClientError } from "@trpc/client";
import type { inferRouterOutputs } from "@trpc/server";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { api } from "@/lib/trpc-client";

type Area = inferRouterOutputs<AppRouter>["directory"]["areas"][number];
type Place = { areaSlug: string; landmark: string; floor: number; hasLift: boolean; point?: { lat: number; lng: number } };
const field = "mt-1 block w-full rounded border border-stone-300 bg-white p-2";
const emptyPlace: Place = { areaSlug: "", landmark: "", floor: 0, hasLift: false };

export default function NewRequestPage() {
  return <Suspense><NewRequest /></Suspense>;
}

function NewRequest() {
  const locale = useParams<{ locale: Locale }>().locale;
  const router = useRouter();
  const moverSlug = useSearchParams().get("mover") ?? undefined;
  const [areas, setAreas] = useState<Area[]>([]);
  const [moverName, setMoverName] = useState<string | null>(null);
  const [houseSize, setHouseSize] = useState<HouseSize>("br1");
  const [pickup, setPickup] = useState<Place>(emptyPlace);
  const [dropoff, setDropoff] = useState<Place>(emptyPlace);
  const [moveDate, setMoveDate] = useState("");
  const [timeWindow, setTimeWindow] = useState<"morning" | "afternoon" | "evening" | "flexible">("flexible");
  const [addons, setAddons] = useState<Addon[]>([]);
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api.directory.areas.query().then(setAreas);
    if (moverSlug) api.directory.mover.query({ slug: moverSlug }).then((m) => setMoverName(m.name), () => setError("MOVER_NOT_FOUND"));
  }, [moverSlug]);

  const pointOf = (p: Place) => {
    const c = areas.find((a) => a.slug === p.areaSlug)?.center;
    return p.point ?? (c ? { lat: c.y, lng: c.x } : null);
  };
  const from = pointOf(pickup), to = pointOf(dropoff);
  const est = from && to && moveDate
    ? estimate({
        houseSize, distanceKm: roadDistanceKm(from, to), addons, moveDate: new Date(`${moveDate}T09:00:00+03:00`),
        floorsWithoutLift: (pickup.hasLift ? 0 : pickup.floor) + (dropoff.hasLift ? 0 : dropoff.floor),
      })
    : null;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const r = await api.requests.create.mutate({ houseSize, pickup, dropoff, moveDate, timeWindow, addons, notes, targetMoverSlug: moverSlug });
      router.push(`/${locale}/requests/${r.id}`);
    } catch (err) {
      setBusy(false);
      if (err instanceof TRPCClientError && err.data?.code === "UNAUTHORIZED") router.push(`/${locale}/sign-in?next=${encodeURIComponent(location.pathname + location.search)}`);
      else setError(err instanceof TRPCClientError ? err.message : "UNKNOWN");
    }
  }

  const placeFields = (label: string, value: Place, set: (p: Place) => void, allowLocation: boolean) => (
    <fieldset className="space-y-2 rounded bg-white p-3 shadow-sm">
      <legend className="font-semibold">{label}</legend>
      <label className="block">{t(locale, "req.area")}
        <select className={field} required value={value.areaSlug} onChange={(e) => set({ ...value, areaSlug: e.target.value, point: undefined })}>
          <option value="" />
          {areas.map((a) => <option key={a.slug} value={a.slug}>{a.name}</option>)}
        </select>
      </label>
      {allowLocation && (
        <button type="button" className="text-sm underline" onClick={() => navigator.geolocation.getCurrentPosition(
          (pos) => set({ ...value, point: { lat: pos.coords.latitude, lng: pos.coords.longitude } }), () => {}, { enableHighAccuracy: true })}>
          {value.point ? t(locale, "req.locationSet") : t(locale, "req.useLocation")}
        </button>
      )}
      <label className="block">{t(locale, "req.landmark")}<input className={field} maxLength={200} value={value.landmark} onChange={(e) => set({ ...value, landmark: e.target.value })} /></label>
      <div className="flex items-end gap-4">
        <label className="block">{t(locale, "req.floor")}<input className={field} type="number" min={0} max={40} value={value.floor} onChange={(e) => set({ ...value, floor: Math.max(0, e.target.valueAsNumber || 0) })} /></label>
        <label className="flex items-center gap-1 pb-2"><input type="checkbox" checked={value.hasLift} onChange={(e) => set({ ...value, hasLift: e.target.checked })} /> {t(locale, "req.lift")}</label>
      </div>
    </fieldset>
  );

  return (
    <main className="mx-auto max-w-xl space-y-4 p-4">
      <h1 className="text-2xl font-bold">{t(locale, "req.title")}</h1>
      {moverName && <p className="rounded bg-emerald-50 p-2">{t(locale, "req.toMover", { name: moverName })}</p>}
      <form onSubmit={submit} className="space-y-4">
        <label className="block">{t(locale, "calc.houseSize")}
          <select className={field} value={houseSize} onChange={(e) => setHouseSize(e.target.value as HouseSize)}>
            {HOUSE_SIZES.map((s) => <option key={s} value={s}>{t(locale, `size.${s}`)}</option>)}
          </select>
        </label>
        {placeFields(t(locale, "req.pickup"), pickup, setPickup, true)}
        {placeFields(t(locale, "req.dropoff"), dropoff, setDropoff, false)}
        <div className="flex gap-4">
          <label className="block grow">{t(locale, "calc.date")}<input className={field} type="date" required min={nairobiToday()} value={moveDate} onChange={(e) => setMoveDate(e.target.value)} /></label>
          <label className="block grow">{t(locale, "req.timeWindow")}
            <select className={field} value={timeWindow} onChange={(e) => setTimeWindow(e.target.value as typeof timeWindow)}>
              {(["morning", "afternoon", "evening", "flexible"] as const).map((w) => <option key={w} value={w}>{t(locale, `time.${w}`)}</option>)}
            </select>
          </label>
        </div>
        <fieldset>
          <legend>{t(locale, "calc.addons")}</legend>
          {ADDONS.map((a) => (
            <label key={a} className="mr-4 inline-flex items-center gap-1">
              <input type="checkbox" checked={addons.includes(a)} onChange={(e) => setAddons(e.target.checked ? [...addons, a] : addons.filter((x) => x !== a))} />
              {t(locale, `addon.${a}`)}
            </label>
          ))}
        </fieldset>
        <label className="block">{t(locale, "req.notes")}<textarea className={field} maxLength={1000} value={notes} onChange={(e) => setNotes(e.target.value)} /></label>
        {est && <p aria-live="polite" className="rounded bg-emerald-50 p-3 font-semibold">{t(locale, "req.estimate", { low: est.low.toLocaleString("en-KE"), high: est.high.toLocaleString("en-KE") })}</p>}
        <p className="text-sm text-stone-600">{t(locale, "req.privacy")}</p>
        {error && <p role="alert" className="text-red-700">{t(locale, "mover.error", { code: error })}</p>}
        <button disabled={busy} className="w-full rounded bg-emerald-700 p-3 font-semibold text-white disabled:opacity-50">{t(locale, "req.submit")}</button>
      </form>
      <Link className="text-sm underline" href={`/${locale}/requests`}>{t(locale, "nav.myRequests")}</Link>
    </main>
  );
}
