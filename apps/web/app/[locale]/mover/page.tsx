"use client";

import type { AppRouter } from "@movinghub/api";
import { requiredDocs, VEHICLE_CLASSES, type DocType, type VehicleClass } from "@movinghub/core";
import { t, type Locale, type MessageKey } from "@movinghub/i18n";
import type { inferRouterOutputs } from "@trpc/server";
import { TRPCClientError } from "@trpc/client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { compressImage } from "@/lib/compress-image";
import { browserSupabase } from "@/lib/supabase-browser";
import { api } from "@/lib/trpc-client";

type App = inferRouterOutputs<AppRouter>["mover"]["get"];
type Areas = inferRouterOutputs<AppRouter>["directory"]["areas"];
const field = "mt-1 block w-full rounded border border-stone-300 bg-white p-2";
const button = "rounded bg-emerald-700 px-4 py-2 font-semibold text-white disabled:opacity-50";
const errorCode = (e: unknown) => (e instanceof TRPCClientError ? (e.data?.code === "UNAUTHORIZED" ? "UNAUTHORIZED" : e.message) : "UNKNOWN");

export default function MoverHome() {
  const locale = useParams<{ locale: Locale }>().locale;
  const [app, setApp] = useState<App | null | "signed-out" | "loading">("loading");
  const [areas, setAreas] = useState<Areas>([]);
  const [error, setError] = useState<string | null>(null);

  async function run(fn: () => Promise<App | unknown>) {
    setError(null);
    try {
      const result = await fn();
      setApp(result && typeof result === "object" && "missing" in result ? (result as App) : await api.mover.get.query());
    } catch (e) {
      setError(errorCode(e));
    }
  }

  useEffect(() => {
    api.directory.areas.query().then(setAreas);
    api.mover.get.query().then(setApp, (e) => {
      const code = errorCode(e);
      if (code === "UNAUTHORIZED" || code === "CALL_ME_ENSURE") setApp("signed-out");
      else if (code === "NOT_A_MOVER") setApp(null);
      else setError(code);
    });
  }, []);

  if (app === "loading") return <main className="p-4" />;
  if (app === "signed-out")
    return (
      <main className="mx-auto max-w-xl space-y-4 p-4">
        <h1 className="text-2xl font-bold">{t(locale, "mover.title")}</h1>
        <Link className="underline" href={`/${locale}/sign-in?next=/${locale}/mover`}>{t(locale, "mover.signInFirst")}</Link>
      </main>
    );

  return (
    <main className="mx-auto max-w-xl space-y-6 p-4">
      <h1 className="text-2xl font-bold">{t(locale, "mover.title")}</h1>
      {error && <p role="alert" className="text-red-700">{t(locale, "mover.error", { code: error })}</p>}
      {app === null ? <ApplyForm locale={locale} onApply={(input) => run(() => api.mover.create.mutate(input))} /> : (
        <>
          <StatusBanner app={app} locale={locale} />
          <AreasForm app={app} areas={areas} locale={locale} onSave={(slugs) => run(() => api.mover.setAreas.mutate({ areaSlugs: slugs }))} />
          <Vehicles app={app} locale={locale} onAdd={(v) => run(() => api.mover.addVehicle.mutate(v))} />
          <Documents app={app} locale={locale} onUploaded={(type, path) => run(() => api.mover.addDocument.mutate({ type, path }))} onError={setError} />
          {(app.mover.status === "applied" || app.mover.status === "rejected") && (
            <section className="space-y-2">
              {!app.canSubmit && (
                <p className="text-sm">
                  {t(locale, "mover.missing")}:{" "}
                  {[...app.missing.docs.map((d) => t(locale, `doc.${d}`)), ...(app.missing.vehicle ? [t(locale, "mover.vehicles")] : []), ...(app.missing.areas ? [t(locale, "mover.areas")] : [])].join(", ")}
                </p>
              )}
              <button className={button} disabled={!app.canSubmit} onClick={() => run(() => api.mover.submit.mutate())}>{t(locale, "mover.submit")}</button>
            </section>
          )}
        </>
      )}
    </main>
  );
}

function ApplyForm({ locale, onApply }: { locale: Locale; onApply: (input: Parameters<typeof api.mover.create.mutate>[0]) => void }) {
  const [type, setType] = useState<"individual" | "company">("individual");
  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        onApply({
          type,
          name: String(f.get("name")),
          bio: String(f.get("bio")),
          kraPin: String(f.get("kraPin") || "") || undefined,
          acceptsSameDay: f.get("sameDay") === "on",
        });
      }}
    >
      <fieldset>
        <legend>{t(locale, "mover.type")}</legend>
        {(["individual", "company"] as const).map((v) => (
          <label key={v} className="mr-4 inline-flex items-center gap-1">
            <input type="radio" checked={type === v} onChange={() => setType(v)} /> {t(locale, `mover.type.${v}`)}
          </label>
        ))}
      </fieldset>
      <label className="block">{t(locale, "mover.name")}<input name="name" className={field} required minLength={2} maxLength={80} /></label>
      <label className="block">{t(locale, "mover.bio")}<textarea name="bio" className={field} maxLength={1000} /></label>
      <label className="block">{t(locale, "mover.kraPin")}<input name="kraPin" className={field} required={type === "company"} pattern="[AaPp][0-9]{9}[A-Za-z]" /></label>
      <label className="flex items-center gap-2"><input type="checkbox" name="sameDay" /> {t(locale, "mover.sameDay")}</label>
      <button className={button}>{t(locale, "mover.apply")}</button>
    </form>
  );
}

function StatusBanner({ app, locale }: { app: App; locale: Locale }) {
  const s = app.mover.status;
  return (
    <div className="rounded bg-amber-50 p-3">
      <p>{t(locale, `mover.status.${s}`, { reason: app.mover.rejectionReason ?? "" })}</p>
      {s === "approved" && (
        <p className="space-x-4">
          <Link className="font-semibold underline" href={`/${locale}/mover/feed`}>{t(locale, "nav.feed")}</Link>
          <Link className="underline" href={`/${locale}/movers/${app.mover.slug}`}>{t(locale, "mover.profileLink")}</Link>
        </p>
      )}
    </div>
  );
}

function AreasForm({ app, areas, locale, onSave }: { app: App; areas: Areas; locale: Locale; onSave: (slugs: string[]) => void }) {
  const [picked, setPicked] = useState(() => new Set(app.areas.map((a) => a.slug)));
  return (
    <section>
      <h2 className="text-lg font-semibold">{t(locale, "mover.areas")}</h2>
      <div className="grid grid-cols-2 gap-1">
        {areas.map((a) => (
          <label key={a.slug} className="flex items-center gap-1">
            <input type="checkbox" checked={picked.has(a.slug)} onChange={(e) => {
              const next = new Set(picked);
              if (e.target.checked) next.add(a.slug); else next.delete(a.slug);
              setPicked(next);
            }} />
            {a.name}
          </label>
        ))}
      </div>
      <button className={`${button} mt-2`} disabled={picked.size === 0} onClick={() => onSave([...picked])}>{t(locale, "mover.saveAreas")}</button>
    </section>
  );
}

function Vehicles({ app, locale, onAdd }: { app: App; locale: Locale; onAdd: (v: { regNumber: string; class: VehicleClass }) => void }) {
  return (
    <section className="space-y-2">
      <h2 className="text-lg font-semibold">{t(locale, "mover.vehicles")}</h2>
      <ul className="list-inside list-disc">{app.vehicles.map((v) => <li key={v.id}>{v.regNumber} · {t(locale, `vehicle.${v.class}`)}</li>)}</ul>
      <form className="flex flex-wrap items-end gap-2" onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        onAdd({ regNumber: String(f.get("reg")), class: f.get("class") as VehicleClass });
        e.currentTarget.reset();
      }}>
        <label>{t(locale, "mover.regNumber")}<input name="reg" className={field} required pattern="\s*[Kk][A-Za-z]{2}\s*[0-9]{3}\s*[A-Za-z]?\s*" /></label>
        <label>{t(locale, "mover.vehicleClass")}
          <select name="class" className={field}>{VEHICLE_CLASSES.map((c) => <option key={c} value={c}>{t(locale, `vehicle.${c}`)}</option>)}</select>
        </label>
        <button className={button}>{t(locale, "mover.addVehicle")}</button>
      </form>
    </section>
  );
}

function Documents({ app, locale, onUploaded, onError }: { app: App; locale: Locale; onUploaded: (type: DocType, path: string) => Promise<void>; onError: (code: string) => void }) {
  const [busy, setBusy] = useState<DocType | null>(null);
  const types: DocType[] = [...requiredDocs(app.mover.type), "logbook", "git_insurance"];

  async function upload(type: DocType, file: File) {
    setBusy(type);
    try {
      const { path, token } = await api.mover.docUploadUrl.mutate({ type });
      const body = await compressImage(file);
      const { error } = await browserSupabase().storage.from("mover-docs").uploadToSignedUrl(path, token, body, { contentType: body.type });
      if (error) throw new Error("UPLOAD_FAILED");
      await onUploaded(type, path);
    } catch (e) {
      onError(errorCode(e) === "UNKNOWN" ? "UPLOAD_FAILED" : errorCode(e));
    } finally {
      setBusy(null);
    }
  }

  return (
    <section className="space-y-2">
      <h2 className="text-lg font-semibold">{t(locale, "mover.documents")}</h2>
      <p className="text-sm text-stone-600">{t(locale, "mover.docsHint")}</p>
      <ul className="space-y-2">
        {types.map((type) => {
          const latest = app.docs.filter((d) => d.type === type).at(-1);
          return (
            <li key={type} className="flex flex-wrap items-center justify-between gap-2 rounded bg-white p-2 shadow-sm">
              <span>
                {t(locale, `doc.${type}`)}
                {latest && <span className="ml-2 text-sm text-stone-600">({t(locale, `docStatus.${latest.status}` as MessageKey)}{latest.reviewNote ? `: ${latest.reviewNote}` : ""})</span>}
              </span>
              <label className="cursor-pointer text-sm underline">
                {busy === type ? t(locale, "mover.uploading") : t(locale, "mover.upload")}
                <input type="file" accept="image/*,application/pdf" className="sr-only" disabled={busy !== null}
                  onChange={(e) => e.target.files?.[0] && upload(type, e.target.files[0])} />
              </label>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
