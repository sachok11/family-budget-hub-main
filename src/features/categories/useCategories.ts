import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Tables } from "@/integrations/supabase/types";

export const useCategories = (budgetId: string | null) => {
  const [categories, setCategories] = useState<Tables<"categories">[]>([]);
  const [loading, setLoading] = useState(false);

  const refresh = async () => {
    if (!budgetId) {
      setCategories([]);
      return;
    }
    setLoading(true);
    const { data } = await supabase.from("categories").select("*").eq("budget_id", budgetId);
    setCategories(data || []);
    setLoading(false);
  };

  useEffect(() => {
    refresh();
  }, [budgetId]);

  return { categories, loading, refresh };
};
