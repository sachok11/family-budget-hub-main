import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Tables } from "@/integrations/supabase/types";

export type TransactionWithRelations = Tables<"transactions"> & {
  category: Tables<"categories">;
  member: Tables<"family_members">;
};

interface Opts {
  limit?: number;
  withRelations?: boolean;
}

export const useRangeTransactions = (
  budgetId: string | null,
  start: string,
  end: string,
  opts: Opts = {},
) => {
  const [transactions, setTransactions] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(async () => {
    if (!budgetId) {
      setTransactions([]);
      return;
    }
    setLoading(true);
    let query = supabase
      .from("transactions")
      .select(opts.withRelations ? "*, category:categories(*), member:family_members(*)" : "*")
      .eq("budget_id", budgetId)
      .gte("date", start)
      .lte("date", end)
      .order("date", { ascending: false })
      .order("created_at", { ascending: false });
    if (opts.limit) query = query.limit(opts.limit);
    const { data } = await query;
    setTransactions(data || []);
    setLoading(false);
  }, [budgetId, start, end, opts.limit, opts.withRelations]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { transactions, loading, refresh };
};
