import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { AmountInput } from "@/components/AmountInput";
import { useTranslation } from "react-i18next";
import { currencySymbol } from "@/lib/money";
import { handle } from "@/lib/handle";
import { supabase } from "@/integrations/supabase/client";
import { useProfile } from "@/contexts/ProfileContext";
import CurrencyPicker from "./CurrencyPicker";

const MonthlyLimitCard = () => {
  const { budgetId, currentBudget, currency, refreshBudgets } = useProfile();
  const { t } = useTranslation();
  const [limit, setLimit] = useState("");

  useEffect(() => {
    if (currentBudget) setLimit(String(currentBudget.monthly_limit));
  }, [currentBudget?.monthly_limit]);

  if (!currentBudget) return null;

  const save = () =>
    handle(
      supabase.from("budgets").update({ monthly_limit: parseFloat(limit) }).eq("id", budgetId!),
      { onSuccess: refreshBudgets },
    );

  const setCurrency = (code: string) =>
    handle(supabase.from("budgets").update({ currency: code }).eq("id", budgetId!), {
      onSuccess: refreshBudgets,
    });

  return (
    <div className="bg-card rounded-2xl p-5 space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-foreground">{t("budget.monthlyLimit")} ({currentBudget.name})</p>
        <CurrencyPicker
          value={currency}
          onChange={setCurrency}
          trigger={
            <button className="text-xs px-2 py-1 rounded bg-secondary text-foreground">
              {currencySymbol(currency)} {currency}
            </button>
          }
        />
      </div>
      <div className="flex gap-2">
        <AmountInput value={limit} onValueChange={setLimit} className="bg-secondary border-border h-12" />
        <Button onClick={save} className="h-12 px-6">
          {t("common.save")}
        </Button>
      </div>
    </div>
  );
};

export default MonthlyLimitCard;
