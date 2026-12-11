export type MoverType = "individual" | "company";
export type DocType =
  | "national_id_front" | "national_id_back" | "selfie" | "kra_pin" | "driving_licence" | "good_conduct"
  | "business_permit" | "git_insurance" | "logbook" | "ntsa_inspection" | "vehicle_photo";
export type DocStatus = "pending" | "approved" | "rejected" | "expired";
export type MoverStatus = "applied" | "under_review" | "approved" | "rejected" | "suspended" | "banned";

/** Documents a mover must have before ops can approve them (docs/06). Insurance is optional (badge only). */
export function requiredDocs(type: MoverType): DocType[] {
  const base: DocType[] = ["national_id_front", "national_id_back", "selfie", "driving_licence", "good_conduct", "vehicle_photo"];
  return type === "company" ? [...base, "kra_pin", "business_permit"] : base;
}

type Doc = { type: DocType; status: DocStatus };
type Application = { type: MoverType; docs: Doc[]; vehicles: number; areas: number };

const has = (docs: Doc[], type: DocType, ok: DocStatus[]) => docs.some((d) => d.type === type && ok.includes(d.status));

/** What is still missing before the application can go to ops. Rejected/expired docs must be re-uploaded. */
export function missingForSubmit(a: Application) {
  const docs: DocType[] = requiredDocs(a.type).filter((t) => !has(a.docs, t, ["pending", "approved"]));
  // A vehicle needs a logbook or an NTSA inspection photo.
  if (!has(a.docs, "logbook", ["pending", "approved"]) && !has(a.docs, "ntsa_inspection", ["pending", "approved"])) docs.push("logbook");
  return { docs, vehicle: a.vehicles === 0, areas: a.areas === 0 };
}

export const canSubmit = (a: Application) => {
  const m = missingForSubmit(a);
  return m.docs.length === 0 && !m.vehicle && !m.areas;
};

/** Ops can approve only once every required document is approved. */
export const canApprove = (a: Application) =>
  canSubmit({ ...a, docs: a.docs.filter((d) => d.status === "approved") });

const MOVER_FLOW: Record<MoverStatus, MoverStatus[]> = {
  applied: ["under_review", "banned"],
  under_review: ["approved", "rejected", "applied", "banned"],
  rejected: ["under_review", "banned"],
  approved: ["suspended", "banned"],
  suspended: ["approved", "banned"],
  banned: [],
};
export const canMoveMover = (from: MoverStatus, to: MoverStatus) => MOVER_FLOW[from].includes(to);

/** URL-safe profile slug from a business or person name. */
export const slugify = (name: string) =>
  name.normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60);
