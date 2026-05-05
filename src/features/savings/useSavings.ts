import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Tables } from "@/integrations/supabase/types";

export const useSavingsGoals = (budgetId: string | null) => {
  const [goals, setGoals] = useState<Tables<"savings_goals">[]>([]);
  const [loading, setLoading] = useState(false);

  const refresh = async () => {
    if (!budgetId) {
      setGoals([]);
      return;
    }
    setLoading(true);
    const { data } = await supabase
      .from("savings_goals")
      .select("*")
      .eq("budget_id", budgetId)
      .order("created_at");
    setGoals(data || []);
    setLoading(false);
  };

  useEffect(() => {
    refresh();
  }, [budgetId]);

  return { goals, loading, refresh };
};

/**
 * Sum income transactions in a date range. Used for percentage goals and sweep previews.
 * Backward-compatible: pass (budgetId, monthStart) and it will treat that as start with no end.
 */
export const useRangeIncome = (budgetId: string | null, start: string, end?: string) => {
  const [income, setIncome] = useState(0);

  useEffect(() => {
    if (!budgetId) {
      setIncome(0);
      return;
    }
    (async () => {
      const { data: cats } = await supabase
        .from("categories")
        .select("id,type")
        .eq("budget_id", budgetId);
      const incomeIds = (cats || []).filter((c) => c.type === "income").map((c) => c.id);
      if (!incomeIds.length) {
        setIncome(0);
        return;
      }
      let q = supabase
        .from("transactions")
        .select("amount")
        .eq("budget_id", budgetId)
        .gte("date", start)
        .in("category_id", incomeIds);
      if (end) q = q.lte("date", end);
      const { data: txns } = await q;
      setIncome((txns || []).reduce((s, t) => s + Number(t.amount), 0));
    })();
  }, [budgetId, start, end]);

  return income;
};

// Backward compat alias
export const useMonthlyIncome = useRangeIncome;
