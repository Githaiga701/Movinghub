import { t, type Locale } from "@movinghub/i18n";
import { revalidatePath } from "next/cache";
import { adminApi } from "../../guard";

export default async function ReviewMover({ params }: PageProps<"/[locale]/admin/movers/[id]">) {
  const { locale: l, id } = await params;
  const locale = l as Locale;
  const api = await adminApi(locale);
  const app = await api.admin.movers.get({ id });
  const path = `/${locale}/admin/movers/${id}`;

  async function reviewDoc(form: FormData) {
    "use server";
    // Re-checks admin rights on every action, not just on page load.
    await (await adminApi(locale)).admin.documents.review({
      id: String(form.get("docId")),
      decision: form.get("decision") === "approved" ? "approved" : "rejected",
      note: String(form.get("note") || "") || undefined,
    });
    revalidatePath(path);
  }

  async function setStatus(form: FormData) {
    "use server";
    await (await adminApi(locale)).admin.movers.setStatus({
      id,
      status: form.get("status") as "approved" | "rejected" | "suspended" | "banned",
      reason: String(form.get("reason") || "") || undefined,
    });
    revalidatePath(path);
  }

  const field = "rounded border border-stone-300 bg-white p-1";
  return (
    <main className="mx-auto max-w-2xl space-y-6 p-4">
      <header>
        <h1 className="text-2xl font-bold">{app.mover.businessName ?? app.owner.name} · {app.mover.status}</h1>
        <p>{t(locale, "admin.owner", { name: app.owner.name ?? "", phone: app.owner.phone })}</p>
        <p className="text-sm">{app.mover.type} · KRA {app.mover.kraPin ?? "—"} · {app.areas.map((a) => a.name).join(", ")}</p>
        <p className="text-sm">{app.vehicles.map((v) => `${v.regNumber} (${v.class})`).join(", ")}</p>
        {app.mover.bio && <p className="mt-2">{app.mover.bio}</p>}
      </header>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold">{t(locale, "mover.documents")}</h2>
        {app.docs.map((d) => (
          <form key={d.id} action={reviewDoc} className="flex flex-wrap items-center gap-2 rounded bg-white p-2 shadow-sm">
            <input type="hidden" name="docId" value={d.id} />
            <span className="grow">{t(locale, `doc.${d.type}`)} · {t(locale, `docStatus.${d.status}`)}</span>
            <a className="underline" href={d.url} target="_blank" rel="noreferrer">{t(locale, "admin.view")}</a>
            <input name="note" placeholder={t(locale, "admin.note")} className={field} defaultValue={d.reviewNote ?? ""} />
            <button name="decision" value="approved" className="rounded bg-emerald-700 px-2 py-1 text-white">{t(locale, "admin.approveDoc")}</button>
            <button name="decision" value="rejected" className="rounded bg-red-700 px-2 py-1 text-white">{t(locale, "admin.rejectDoc")}</button>
          </form>
        ))}
      </section>

      <form action={setStatus} className="space-y-2 rounded bg-white p-3 shadow-sm">
        {!app.canApprove && app.mover.status === "under_review" && <p className="text-sm text-amber-800">{t(locale, "admin.notReady")}</p>}
        <select name="status" className={field}>
          {(["approved", "rejected", "suspended", "banned"] as const).map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <input name="reason" placeholder={t(locale, "admin.reason")} className={`${field} w-full`} />
        <button className="rounded bg-stone-800 px-3 py-1 text-white">{t(locale, "admin.setStatus")}</button>
      </form>
    </main>
  );
}
