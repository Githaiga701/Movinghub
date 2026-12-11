export type Point = { lat: number; lng: number };

// 0.005° ≈ 550 m at Nairobi's latitude. Snapping to a fixed grid (not a random offset) means repeat views can't be averaged back to the real point.
const GRID = 0.005;
const snap = (v: number) => Number((Math.floor(v / GRID) * GRID + GRID / 2).toFixed(4));
export const fuzzPoint = (p: Point): Point => ({ lat: snap(p.lat), lng: snap(p.lng) });

export type ConversationShares = { customerContactSharedAt: Date | null; addressSharedAt: Date | null } | null;

export type RequestForMover = {
  pickupPoint: Point;
  pickupPointFuzzed: Point;
  pickupLandmark: string;
  dropoffPoint: Point;
  dropoffPointFuzzed: Point;
  dropoffLandmark: string;
  customerPhone: string;
};

/**
 * What a mover may see of a request. Exact points, landmarks and phone stay hidden
 * until the customer shares them in this mover's conversation (docs/09 invariants).
 */
export function requestForMover(r: RequestForMover, convo: ConversationShares) {
  const address = !!convo?.addressSharedAt;
  return {
    pickupPoint: address ? r.pickupPoint : r.pickupPointFuzzed,
    pickupLandmark: address ? r.pickupLandmark : null,
    dropoffPoint: address ? r.dropoffPoint : r.dropoffPointFuzzed,
    dropoffLandmark: address ? r.dropoffLandmark : null,
    customerPhone: convo?.customerContactSharedAt ? r.customerPhone : null,
  };
}
