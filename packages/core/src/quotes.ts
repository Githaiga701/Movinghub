import type { QuoteStatus, RequestStatus } from "./lifecycle";

export const MAX_QUOTES_PER_REQUEST = 5;
export type Plan = "free" | "pro" | "business";

export type QuoteCheck =
  | { ok: true; pays: "plan" | "free_allowance" | "credit" }
  | { ok: false; reason: "REQUEST_CLOSED" | "QUOTE_LIMIT_REACHED" | "NO_CREDITS" };

/** Can this mover send a quote, and what pays for it? Run inside the transaction that debits the credit. */
export function checkQuote(args: {
  requestStatus: RequestStatus;
  activeQuotes: number;
  plan: Plan;
  monthlyFreeRemaining: number;
  creditBalance: number;
  billingEnabled: boolean;
}): QuoteCheck {
  if (args.requestStatus !== "open") return { ok: false, reason: "REQUEST_CLOSED" };
  if (args.activeQuotes >= MAX_QUOTES_PER_REQUEST) return { ok: false, reason: "QUOTE_LIMIT_REACHED" };
  // Billing is flagged off for the first months: quoting is free for everyone (docs/04).
  if (!args.billingEnabled || args.plan !== "free") return { ok: true, pays: "plan" };
  if (args.monthlyFreeRemaining > 0) return { ok: true, pays: "free_allowance" };
  if (args.creditBalance > 0) return { ok: true, pays: "credit" };
  return { ok: false, reason: "NO_CREDITS" };
}

export const creditBalance = (ledger: { delta: number }[]) => ledger.reduce((sum, e) => sum + e.delta, 0);

/** A credit spent on a quote the customer never opened is refunded when the quote expires. */
export const refundsCredit = (quote: { status: QuoteStatus; viewedAt: Date | null; paidWithCredit: boolean }) =>
  quote.paidWithCredit && quote.status === "expired" && quote.viewedAt === null;
