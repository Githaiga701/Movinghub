export type RequestStatus = "draft" | "open" | "hired" | "closed_no_hire" | "expired" | "cancelled";
export type QuoteStatus = "sent" | "viewed" | "shortlisted" | "hired" | "declined" | "withdrawn" | "expired";

const REQUEST_FLOW: Record<RequestStatus, RequestStatus[]> = {
  draft: ["open", "cancelled"],
  open: ["hired", "closed_no_hire", "expired", "cancelled"],
  // An expired request can still be marked hired: the "Did you find a mover?" follow-up (docs/05).
  expired: ["hired", "closed_no_hire"],
  hired: [],
  closed_no_hire: [],
  cancelled: [],
};

const QUOTE_FLOW: Record<QuoteStatus, QuoteStatus[]> = {
  sent: ["viewed", "withdrawn", "expired", "declined"],
  viewed: ["shortlisted", "hired", "declined", "withdrawn", "expired"],
  shortlisted: ["hired", "declined", "withdrawn", "expired"],
  hired: [],
  declined: [],
  withdrawn: [],
  expired: ["hired"],
};

export const canMoveRequest = (from: RequestStatus, to: RequestStatus) => REQUEST_FLOW[from].includes(to);
export const canMoveQuote = (from: QuoteStatus, to: QuoteStatus) => QUOTE_FLOW[from].includes(to);

/** How long movers can quote, by how far away the move is (docs/05). */
export function quoteWindowHours(moveDate: Date, now: Date): number {
  const day = (d: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Nairobi" }).format(d);
  if (day(moveDate) === day(now)) return 1;
  return moveDate.getTime() - now.getTime() >= 3 * 24 * 3600_000 ? 24 : 4;
}

export type HireStatus = "claimed_by_customer" | "claimed_by_mover" | "confirmed" | "disputed";

/** Reviews need a confirmed hire, or an undisputed claim older than 48 h (docs/09). */
export const canReview = (hire: { status: HireStatus; claimedAt: Date }, now: Date) =>
  hire.status === "confirmed" ||
  (hire.status !== "disputed" && now.getTime() - hire.claimedAt.getTime() >= 48 * 3600_000);

/** When the quote window closes. */
export const quoteWindowEndsAt = (moveDate: Date, now: Date) => new Date(now.getTime() + quoteWindowHours(moveDate, now) * 3600_000);

/** Today's date in Nairobi, as YYYY-MM-DD. */
export const nairobiToday = (now = new Date()) => new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Nairobi" }).format(now);
