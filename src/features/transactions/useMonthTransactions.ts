import { monthEndISO } from "@/lib/dates";
import { useRangeTransactions } from "./useRangeTransactions";

export type { TransactionWithRelations } from "./useRangeTransactions";

/** Backward-compat: read transactions for a single month given its start. */
export const useMonthTransactions = (
  budgetId: string | null,
  monthStart: string,
  opts: { limit?: number; withRelations?: boolean } = {},
) => {
  const [y, m] = monthStart.split("-").map(Number);
  const end = monthEndISO(new Date(y, m - 1, 1));
  return useRangeTransactions(budgetId, monthStart, end, opts);
};
