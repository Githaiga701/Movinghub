import { describe, expect, it } from "vitest";
import {
  bayesianRating, canMoveQuote, canMoveRequest, canReview, checkQuote, creditBalance, estimate,
  fuzzPoint, isMonthEnd, quoteWindowHours, refundsCredit, requestForMover,
} from "./index";

const midMonth = new Date("2027-01-15T09:00:00Z");

describe("estimate", () => {
  it("applies the 03-business-model formula and range", () => {
    // 1BR: 7,500 + 10 km × 100 + 2 floors × 500 + packing 2,500 + cleaning 2,000 = 14,000
    const e = estimate({ houseSize: "br1", distanceKm: 10, floorsWithoutLift: 2, addons: ["packing", "cleaning"], moveDate: midMonth });
    expect(e).toEqual({ low: 11_900, high: 17_500, recommendedVehicleClass: "canter_3t", ruleVersion: 1 });
  });
  it("adds the month-end multiplier and ignores duplicate add-ons", () => {
    const base = { houseSize: "single_items" as const, distanceKm: 0, floorsWithoutLift: 0, addons: ["tv_mount", "tv_mount"] as const };
    const normal = estimate({ ...base, addons: [...base.addons], moveDate: midMonth });
    const monthEnd = estimate({ ...base, addons: [...base.addons], moveDate: new Date("2027-01-30T09:00:00Z") });
    expect(normal.low).toBe(2_100); // 2,500 × 0.85 rounded to 100
    expect(monthEnd.low).toBeGreaterThan(normal.low);
  });
  it("rejects negative input", () => {
    expect(() => estimate({ houseSize: "br2", distanceKm: -1, floorsWithoutLift: 0, addons: [], moveDate: midMonth })).toThrow();
  });
  it("uses Nairobi time for month end", () => {
    expect(isMonthEnd(new Date("2027-01-27T22:00:00Z"))).toBe(true); // already the 28th in Nairobi
    expect(isMonthEnd(new Date("2027-01-06T00:00:00Z"))).toBe(false);
  });
});

describe("lifecycle", () => {
  it("allows only the documented transitions", () => {
    expect(canMoveRequest("open", "hired")).toBe(true);
    expect(canMoveRequest("hired", "open")).toBe(false);
    expect(canMoveRequest("expired", "hired")).toBe(true);
    expect(canMoveQuote("sent", "viewed")).toBe(true);
    expect(canMoveQuote("withdrawn", "hired")).toBe(false);
  });
  it("sizes the quote window by how soon the move is", () => {
    const now = new Date("2027-01-10T06:00:00Z");
    expect(quoteWindowHours(new Date("2027-01-10T12:00:00Z"), now)).toBe(1);
    expect(quoteWindowHours(new Date("2027-01-12T06:00:00Z"), now)).toBe(4);
    expect(quoteWindowHours(new Date("2027-01-14T06:00:00Z"), now)).toBe(24);
  });
  it("gates reviews on a confirmed or aged, undisputed hire", () => {
    const now = new Date("2027-01-10T00:00:00Z");
    const old = new Date("2027-01-07T00:00:00Z");
    expect(canReview({ status: "confirmed", claimedAt: now }, now)).toBe(true);
    expect(canReview({ status: "claimed_by_mover", claimedAt: now }, now)).toBe(false);
    expect(canReview({ status: "claimed_by_mover", claimedAt: old }, now)).toBe(true);
    expect(canReview({ status: "disputed", claimedAt: old }, now)).toBe(false);
  });
});

describe("quotes", () => {
  const ok = { requestStatus: "open" as const, activeQuotes: 0, plan: "free" as const, monthlyFreeRemaining: 0, creditBalance: 0, billingEnabled: true };
  it("blocks closed or full requests", () => {
    expect(checkQuote({ ...ok, requestStatus: "hired" })).toEqual({ ok: false, reason: "REQUEST_CLOSED" });
    expect(checkQuote({ ...ok, activeQuotes: 5 })).toEqual({ ok: false, reason: "QUOTE_LIMIT_REACHED" });
  });
  it("pays from free allowance, then credits", () => {
    expect(checkQuote({ ...ok, monthlyFreeRemaining: 1 })).toEqual({ ok: true, pays: "free_allowance" });
    expect(checkQuote({ ...ok, creditBalance: 2 })).toEqual({ ok: true, pays: "credit" });
    expect(checkQuote(ok)).toEqual({ ok: false, reason: "NO_CREDITS" });
  });
  it("is free for paid plans and while billing is off", () => {
    expect(checkQuote({ ...ok, plan: "pro" })).toEqual({ ok: true, pays: "plan" });
    expect(checkQuote({ ...ok, billingEnabled: false })).toEqual({ ok: true, pays: "plan" });
  });
  it("sums the ledger and refunds only unviewed expired credit quotes", () => {
    expect(creditBalance([{ delta: 10 }, { delta: -1 }, { delta: 1 }])).toBe(10);
    expect(refundsCredit({ status: "expired", viewedAt: null, paidWithCredit: true })).toBe(true);
    expect(refundsCredit({ status: "expired", viewedAt: new Date(), paidWithCredit: true })).toBe(false);
    expect(refundsCredit({ status: "expired", viewedAt: null, paidWithCredit: false })).toBe(false);
  });
});

describe("rating", () => {
  it("pulls small samples toward the prior", () => {
    expect(bayesianRating(5, 1)).toBeCloseTo(4.583, 3);
    expect(bayesianRating(0, 0)).toBe(4.5);
  });
});

describe("privacy", () => {
  const exact = { lat: -1.28638, lng: 36.81723 };
  it("fuzzes to within ~500 m, the same way every time", () => {
    const f = fuzzPoint(exact);
    expect(Math.abs(f.lat - exact.lat)).toBeLessThan(0.005);
    expect(Math.abs(f.lng - exact.lng)).toBeLessThan(0.005);
    expect(f).not.toEqual(exact);
    expect(fuzzPoint({ lat: exact.lat + 0.0001, lng: exact.lng })).toEqual(f);
  });
  const r = {
    pickupPoint: exact, pickupPointFuzzed: fuzzPoint(exact), pickupLandmark: "Gate B, Hse 12",
    dropoffPoint: exact, dropoffPointFuzzed: fuzzPoint(exact), dropoffLandmark: "Blue gate",
    customerPhone: "+254700000001",
  };
  it("hides phone and exact address until the customer shares them", () => {
    expect(requestForMover(r, null)).toEqual({
      pickupPoint: r.pickupPointFuzzed, pickupLandmark: null, dropoffPoint: r.dropoffPointFuzzed, dropoffLandmark: null, customerPhone: null,
    });
    const phoneOnly = requestForMover(r, { customerContactSharedAt: new Date(), addressSharedAt: null });
    expect(phoneOnly.customerPhone).toBe("+254700000001");
    expect(phoneOnly.pickupPoint).toEqual(r.pickupPointFuzzed);
    expect(requestForMover(r, { customerContactSharedAt: null, addressSharedAt: new Date() }).pickupLandmark).toBe("Gate B, Hse 12");
  });
});

import { toKenyanE164 } from "./phone";

describe("phone", () => {
  it("normalises Kenyan mobiles to E.164", () => {
    for (const p of ["0712 345 678", "254712345678", "+254712345678", "712345678", "0112-345-678"]) {
      expect(toKenyanE164(p)).toMatch(/^\+254[17]\d{8}$/);
    }
    expect(toKenyanE164("0712345678")).toBe("+254712345678");
  });
  it("rejects anything else", () => {
    for (const p of ["", "0812345678", "+255712345678", "07123456789", "07123abc78"]) expect(toKenyanE164(p)).toBeNull();
  });
});

import { quoteWindowEndsAt } from "./lifecycle";
import { roadDistanceKm, vehicleFits } from "./geo";

describe("geo", () => {
  it("estimates road distance between two Nairobi points", () => {
    // Westlands → Rongai is about 15 km in a straight line.
    const km = roadDistanceKm({ lat: -1.2676, lng: 36.8108 }, { lat: -1.3963, lng: 36.7448 });
    expect(km).toBeGreaterThan(15);
    expect(km).toBeLessThan(25);
    expect(roadDistanceKm({ lat: -1.3, lng: 36.8 }, { lat: -1.3, lng: 36.8 })).toBe(0);
  });
  it("lets bigger vehicles take smaller jobs, not the reverse", () => {
    expect(vehicleFits("truck_7t", "canter_3t")).toBe(true);
    expect(vehicleFits("canter_3t", "canter_3t")).toBe(true);
    expect(vehicleFits("pickup_1t", "canter_3t")).toBe(false);
  });
});

describe("quote window end", () => {
  it("adds the window to now", () => {
    const now = new Date("2027-01-10T06:00:00Z");
    expect(quoteWindowEndsAt(new Date("2027-01-20T06:00:00Z"), now)).toEqual(new Date("2027-01-11T06:00:00Z"));
    expect(quoteWindowEndsAt(new Date("2027-01-10T12:00:00Z"), now)).toEqual(new Date("2027-01-10T07:00:00Z"));
  });
});
