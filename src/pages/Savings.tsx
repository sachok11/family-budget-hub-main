import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";
import { useTranslation } from "react-i18next";
import { formatMoney } from "@/lib/money";
import { handle } from "@/lib/handle";
import { supabase } from "@/integrations/supabase/client";
import { useProfile } from "@/contexts/ProfileContext";
import { useDateRange } from "@/hooks/useDateRange";
import { formatShortDate } from "@/lib/dates";
import BudgetSwitcher from "@/features/budget/BudgetSwitcher";
import DateRangePicker from "@/components/shared/DateRangePicker";
import SavingsGoalSheet from "@/features/savings/SavingsGoalSheet";
import GoalCard from "@/features/savings/GoalCard";
import AutoFromIncomeSection from "@/features/savings/AutoFromIncomeSection";
import QuickContributeCard from "@/features/savings/QuickContributeCard";
import { useSavingsGoals, useRangeIncome } from "@/features/savings/useSavings";
import { useRangeTransactions } from "@/features/transactions/useRangeTransactions";
import { useRecurringIncome } from "@/features/recurring/useRecurringIncome";
import { useCategories } from "@/features/categories/useCategories";
import { targetForGoal } from "@/features/savings/savingsMath";
import { useMemo } from "react";

const Savings = () => {
  const { budgetId, currency } = useProfile();
  const { t, i18n } = useTranslation();
  const { range, setPreset, setCustom } = useDateRange("thisMonth");
  const { goals, refresh } = useSavingsGoals(budgetId);
  const income = useRangeIncome(budgetId, range.start, range.end);
  const { recurring, refresh: refreshRecurring } = useRecurringIncome(budgetId);
  const { transactions } = useRangeTransactions(budgetId, range.start, range.end);
  const { categories } = useCategories(budgetId);

  const expenseCatIds = useMemo(
    () => new Set(categories.filter((c) => c.type === "expense").map((c) => c.id)),
    [categories],
  );
  const totalExpenses = useMemo(
    () =>
      transactions.reduce(
        (s, t: any) => (expenseCatIds.has(t.category_id) ? s + Number(t.amount) : s),
        0,
      ),
    [transactions, expenseCatIds],
  );
  const remainingBalance = income - totalExpenses;

  const PRESETS = [
    { name: t("savings.presetEmergency"), type: "percentage" as const, value: 10 },
    { name: t("savings.presetInvestments"), type: "percentage" as const, value: 15 },
    { name: t("savings.presetVacation"), type: "percentage" as const, value: 5 },
  ];

  const totalTarget = goals.reduce((s, g) => s + targetForGoal(g, income), 0);
  const remaining = income - totalTarget;

  const remove = (id: string) =>
    handle(supabase.from("savings_goals").delete().eq("id", id), { onSuccess: refresh });

  const addPreset = (p: typeof PRESETS[number]) => {
    if (!budgetId) return;
    return handle(
      supabase.from("savings_goals").insert({
        budget_id: budgetId,
        name: p.name,
        type: p.type,
        value: p.value,
        color: "#4CAF50",
        current_amount: 0,
      }),
      { onSuccess: refresh },
    );
  };

  const refreshAll = () => {
    refresh();
    refreshRecurring();
  };

  return (
    <div className="px-4 pt-6 space-y-5 pb-4">
      <h1 className="text-xl font-bold text-foreground">{t("savings.title")}</h1>
      <div className="flex items-center justify-between gap-2">
        <BudgetSwitcher />
        <DateRangePicker range={range} onPreset={setPreset} onCustom={setCustom} />
      </div>

      <div className="bg-card rounded-2xl p-5 space-y-3">
        <div className="flex items-center justify-between">
          <p className="text-sm font-semibold text-foreground">{t("savings.health")}</p>
          <p className="text-[10px] text-muted-foreground">
            {formatShortDate(range.start, i18n.language)} – {formatShortDate(range.end, i18n.language)}
          </p>
        </div>
        <div className="grid grid-cols-3 gap-2">
          <div>
            <p className="text-[10px] uppercase text-muted-foreground">{t("savings.income")}</p>
            <p className="text-sm font-bold text-budget-green">{formatMoney(income, currency)}</p>
          </div>
          <div>
            <p className="text-[10px] uppercase text-muted-foreground">{t("savings.savings")}</p>
            <p className="text-sm font-bold text-foreground">{formatMoney(totalTarget, currency)}</p>
          </div>
          <div>
            <p className="text-[10px] uppercase text-muted-foreground">{t("savings.remaining")}</p>
            <p className={`text-sm font-bold ${remaining >= 0 ? "text-budget-green" : "text-budget-red"}`}>
              {formatMoney(remaining, currency)}
            </p>
          </div>
        </div>
      </div>

      <div className="space-y-2">
        {goals.map((g) => (
          <GoalCard
            key={g.id}
            goal={g}
            monthlyIncome={income}
            currency={currency}
            isOwner={true}
            onDelete={remove}
          />
        ))}
      </div>

      {recurring.length > 0 ? (
        <AutoFromIncomeSection
          recurring={recurring}
          goals={goals}
          currency={currency}
          onChanged={refreshAll}
        />
      ) : (
        <QuickContributeCard
          goals={goals}
          currency={currency}
          remaining={remainingBalance}
          onContributed={refreshAll}
        />
      )}

      {recurring.length > 0 && (
        <QuickContributeCard
          goals={goals}
          currency={currency}
          remaining={remainingBalance}
          onContributed={refreshAll}
        />
      )}

      <div>
        <p className="text-xs text-muted-foreground mb-2">{t("savings.quickAdd")}</p>
        <div className="flex gap-2 flex-wrap">
          {PRESETS.map((p) => (
            <button
              key={p.name}
              onClick={() => addPreset(p)}
              className="px-3 py-2 rounded-full text-xs bg-card border border-border text-foreground hover:border-primary"
            >
              {p.name} — {p.value}%
            </button>
          ))}
        </div>
      </div>

      <SavingsGoalSheet
        monthlyIncome={income}
        onAdded={refresh}
        trigger={
          <Button variant="outline" className="w-full h-12">
            <Plus className="w-4 h-4 mr-2" /> {t("savings.addGoal")}
          </Button>
        }
      />
    </div>
  );
};

export default Savings;
