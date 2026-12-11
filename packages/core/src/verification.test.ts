import { describe, expect, it } from "vitest";
import { canApprove, canMoveMover, canSubmit, missingForSubmit, requiredDocs, slugify, type DocType } from "./verification";

const docs = (types: DocType[], status: "pending" | "approved" | "rejected" = "pending") => types.map((type) => ({ type, status }));
const individual = { type: "individual" as const, docs: docs([...requiredDocs("individual"), "logbook"]), vehicles: 1, areas: 2 };

describe("mover verification", () => {
  it("companies need more documents", () => {
    expect(requiredDocs("company")).toEqual(expect.arrayContaining(["kra_pin", "business_permit"]));
    expect(requiredDocs("individual")).not.toContain("kra_pin");
  });
  it("lists what is missing before submitting", () => {
    expect(missingForSubmit({ type: "company", docs: [], vehicles: 0, areas: 0 })).toEqual({
      docs: [...requiredDocs("company"), "logbook"], vehicle: true, areas: true,
    });
    expect(canSubmit(individual)).toBe(true);
    expect(canSubmit({ ...individual, docs: docs([...requiredDocs("individual"), "ntsa_inspection"]) })).toBe(true);
    expect(canSubmit({ ...individual, areas: 0 })).toBe(false);
  });
  it("treats rejected documents as missing", () => {
    const withRejectedSelfie = { ...individual, docs: individual.docs.map((d) => (d.type === "selfie" ? { ...d, status: "rejected" as const } : d)) };
    expect(missingForSubmit(withRejectedSelfie).docs).toEqual(["selfie"]);
  });
  it("approves only when every required document is approved", () => {
    expect(canApprove(individual)).toBe(false);
    expect(canApprove({ ...individual, docs: docs([...requiredDocs("individual"), "logbook"], "approved") })).toBe(true);
  });
  it("allows only sensible status changes", () => {
    expect(canMoveMover("under_review", "approved")).toBe(true);
    expect(canMoveMover("applied", "approved")).toBe(false);
    expect(canMoveMover("suspended", "approved")).toBe(true);
    expect(canMoveMover("banned", "approved")).toBe(false);
  });
  it("slugifies names", () => {
    expect(slugify("  Mama Njeri's Movers & Co. ")).toBe("mama-njeri-s-movers-co");
    expect(slugify("Kéroka Haulage")).toBe("keroka-haulage");
  });
});
