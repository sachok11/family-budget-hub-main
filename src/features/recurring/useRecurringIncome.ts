import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Tables } from "@/integrations/supabase/types";

export const useRecurringIncome = (budgetId: string | null) => {
  const [recurring, setRecurring] = useState<Tables<"recurring_income">[]>([]);
  const [loading, setLoading] = useState(false);

  const refresh = async () => {
    if (!budgetId) {
      setRecurring([]);
      return;
    }
    setLoading(true);
    const { data } = await supabase
      .from("recurring_income")
      .select("*")
      .eq("budget_id", budgetId)
      .order("day_of_month");
    setRecurring(data || []);
    setLoading(false);
  };

  useEffect(() => {
    refresh();
  }, [budgetId]);

  return { recurring, loading, refresh };
};
