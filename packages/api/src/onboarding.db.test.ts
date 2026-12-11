// Mover onboarding → admin verification, end to end through the API. Needs the seeded database.
import { requiredDocs } from "@movinghub/core";
import { auditLog, blocklist, createDb, moverDocuments, movers, moverServiceAreas, users, vehicles } from "@movinghub/db";
import { eq, inArray } from "drizzle-orm";
import { afterAll, describe, expect, it } from "vitest";
import { createCaller } from "./index";
import { fakeStorage } from "./test-utils";

const db = createDb();
const PHONES = ["+254799999911", "+254799999912"];
const as = async (phone: string) => {
  const caller = createCaller({ db, authUser: { id: crypto.randomUUID(), phone }, storage: fakeStorage });
  await caller.me.ensure();
  return caller;
};
const admin = () => as("+254700000000");
const customer = () => as("+254700000202");

afterAll(async () => {
  const ids = (await db.select({ id: movers.id }).from(movers).innerJoin(users, eq(users.id, movers.userId)).where(inArray(users.phone, PHONES))).map((m) => m.id);
  if (ids.length) {
    await db.delete(auditLog).where(inArray(auditLog.subjectId, ids));
    const docIds = (await db.select({ id: moverDocuments.id }).from(moverDocuments).where(inArray(moverDocuments.moverId, ids))).map((d) => d.id);
    if (docIds.length) await db.delete(auditLog).where(inArray(auditLog.subjectId, docIds));
    await db.delete(moverDocuments).where(inArray(moverDocuments.moverId, ids));
    await db.delete(vehicles).where(inArray(vehicles.moverId, ids));
    await db.delete(moverServiceAreas).where(inArray(moverServiceAreas.moverId, ids));
    await db.delete(movers).where(inArray(movers.id, ids));
  }
  await db.delete(blocklist).where(eq(blocklist.reason, "test ban"));
  await db.delete(users).where(inArray(users.phone, PHONES));
  await db.$client.end();
});

describe("mover onboarding and verification", () => {
  it("runs from application to approval, and the mover shows up in the directory", async () => {
    const me = await as(PHONES[0]!);
    await expect(me.mover.get()).rejects.toMatchObject({ code: "NOT_FOUND" });
    const mover = await me.mover.create({ type: "individual", name: "Test Mover Onboarding", bio: "Careful moves" });
    expect(mover).toMatchObject({ status: "applied", slug: "test-mover-onboarding" });
    expect((await me.me.get()).role).toBe("mover");
    await expect(me.mover.create({ type: "individual", name: "Again" })).rejects.toMatchObject({ code: "CONFLICT" });

    await expect(me.mover.submit()).rejects.toMatchObject({ code: "PRECONDITION_FAILED" });
    await me.mover.setAreas({ areaSlugs: ["kilimani", "westlands"] });
    await expect(me.mover.setAreas({ areaSlugs: ["atlantis"] })).rejects.toMatchObject({ code: "BAD_REQUEST" });
    const withVehicle = await me.mover.addVehicle({ regNumber: "kzz999z", class: "canter_3t" });
    expect(withVehicle.vehicles[0]!.regNumber).toBe("KZZ 999Z");
    await expect(me.mover.addVehicle({ regNumber: "KZZ 999Z", class: "canter_3t" })).rejects.toMatchObject({ code: "CONFLICT" });

    for (const type of [...requiredDocs("individual"), "logbook" as const]) {
      const { path } = await me.mover.docUploadUrl({ type });
      expect(path.startsWith(`${mover.id}/`)).toBe(true);
      await me.mover.addDocument({ type, path });
    }
    // Someone else's file can't be attached.
    await expect(me.mover.addDocument({ type: "selfie", path: `00000000-0000-0000-0000-000000000000/selfie` })).rejects.toMatchObject({ code: "FORBIDDEN" });
    expect((await me.mover.submit()).mover.status).toBe("under_review");

    // Only admins reach the admin API.
    await expect((await customer()).admin.movers.queue()).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(me.admin.movers.queue()).rejects.toMatchObject({ code: "FORBIDDEN" });

    const ops = await admin();
    expect((await ops.admin.movers.queue()).map((m) => m.id)).toContain(mover.id);
    const review = await ops.admin.movers.get({ id: mover.id });
    expect(review.owner.phone).toBe(PHONES[0]);
    expect(review.docs[0]!.url).toMatch(/^https:\/\/storage\.test\//);
    expect(review.canApprove).toBe(false);
    await expect(ops.admin.movers.setStatus({ id: mover.id, status: "approved" })).rejects.toMatchObject({ code: "PRECONDITION_FAILED" });

    for (const d of review.docs) await ops.admin.documents.review({ id: d.id, decision: "approved" });
    await ops.admin.movers.setStatus({ id: mover.id, status: "approved" });
    const anon = createCaller({ db, authUser: null, storage: fakeStorage });
    expect((await anon.directory.mover({ slug: "test-mover-onboarding" })).areas).toHaveLength(2);

    // Suspension hides the mover again; every decision is in the audit log.
    await expect(ops.admin.movers.setStatus({ id: mover.id, status: "suspended" })).rejects.toMatchObject({ code: "BAD_REQUEST" });
    await ops.admin.movers.setStatus({ id: mover.id, status: "suspended", reason: "no-show report" });
    await expect(anon.directory.mover({ slug: "test-mover-onboarding" })).rejects.toMatchObject({ code: "NOT_FOUND" });
    const log = await db.select().from(auditLog).where(eq(auditLog.subjectId, mover.id));
    expect(log.map((l) => l.action).sort()).toEqual(["mover.approved", "mover.suspended"]);
  });

  it("rejects with a reason, lets the mover fix and resubmit, and bans with a blocklist entry", async () => {
    const me = await as(PHONES[1]!);
    const mover = await me.mover.create({ type: "company", name: "Test Mover Onboarding", kraPin: "p051234567x" });
    expect(mover.slug).toBe("test-mover-onboarding-2");
    expect(mover.kraPin).toBe("P051234567X");
    await me.mover.setAreas({ areaSlugs: ["ruaka"] });
    await me.mover.addVehicle({ regNumber: "KZY 111Y", class: "truck_5t" });
    for (const type of [...requiredDocs("company"), "ntsa_inspection" as const]) await me.mover.addDocument({ type, path: `${mover.id}/${type}` });
    await me.mover.submit();

    const ops = await admin();
    const selfie = (await ops.admin.movers.get({ id: mover.id })).docs.find((d) => d.type === "selfie")!;
    await ops.admin.documents.review({ id: selfie.id, decision: "rejected", note: "blurry" });
    await expect(ops.admin.movers.setStatus({ id: mover.id, status: "rejected" })).rejects.toMatchObject({ code: "BAD_REQUEST" });
    await ops.admin.movers.setStatus({ id: mover.id, status: "rejected", reason: "Selfie is blurry" });

    const back = await me.mover.get();
    expect(back.mover.rejectionReason).toBe("Selfie is blurry");
    expect(back.missing.docs).toEqual(["selfie"]);
    await me.mover.addDocument({ type: "selfie", path: `${mover.id}/selfie-2` });
    expect((await me.mover.submit()).mover.status).toBe("under_review");

    await ops.admin.movers.setStatus({ id: mover.id, status: "banned", reason: "test ban" });
    await expect(me.me.get()).rejects.toMatchObject({ code: "FORBIDDEN" });
    expect(await db.select().from(blocklist).where(eq(blocklist.reason, "test ban"))).toHaveLength(1);
  });
});
