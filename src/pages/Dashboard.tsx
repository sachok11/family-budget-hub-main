import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useProfile } from "@/contexts/ProfileContext";
import { Plus } from "lucide-react";
import { useTranslation } from "react-i18next";
import { formatMoney } from "@/lib/money";
import { formatDate } from "@/lib/dates";
import { useDateRange } from "@/hooks/useDateRange";
import BudgetSwitcher from "@/features/budget/BudgetSwitcher";
import ProfileAvatar from "@/components/shared/ProfileAvatar";
import DateRangePicker from "@/components/shared/DateRangePicker";
import { useCategories } from "@/features/categories/useCategories";
import { useRangeTransactions, TransactionWithRelations } from "@/features/transactions/useRangeTransactions";

const Dashboard = () => {
  const { activeProfile, budgetId, currentBudget, currency } = useProfile();
  const navigate = useNavigate();
  const { t, i18n } = useTranslation();
  const { range, setPreset, setCustom, isCurrentMonth } = useDateRange("thisMonth");
  const { categories } = useCategories(budgetId);
  const { transactions } = useRangeTransactions(budgetId, range.start, range.end, {
    withRelations: true,
  });

  const [expectedIncome, setExpectedIncome] = useState(0);
  const [showLeft, setShowLeft] = useState<boolean>(() => localStorage.getItem("dashboardShowLeft") === "1");

  useEffect(() => {
    localStorage.setItem("dashboardShowLeft", showLeft ? "1" : "0");
  }, [showLeft]);

  useEffect(() => {
    if (!budgetId) return;
    (async () => {
      const { data: rec } = await supabase
        .from("recurring_income")
        .select("amount")
        .eq("budget_id", budgetId)
        .eq("is_active", true);
      setExpectedIncome((rec || []).reduce((s, r) => s + Number(r.amount), 0));
    })();
  }, [budgetId]);

  const categorySpending = useMemo(() => {
    const out: Record<string, number> = {};
    const expenseCatIds = new Set(categories.filter((c) => c.type === "expense").map((c) => c.id));
    transactions.forEach((t: any) => {
      if (expenseCatIds.has(t.category_id)) {
        out[t.category_id] = (out[t.category_id] || 0) + Number(t.amount);
      }
    });
    return out;
  }, [transactions, categories]);

  if (!activeProfile) {
    navigate("/profiles");
    return null;
  }

  const recent = (transactions as TransactionWithRelations[]).slice(0, 10);
  const totalSpent = Object.values(categorySpending).reduce((a, b) => a + b, 0);
  const limit = Number(currentBudget?.monthly_limit) || 3000;
  const remaining = Math.max(limit - totalSpent, 0);
  const percentage = Math.min((totalSpent / limit) * 100, 100);
  const progressColor = percentage < 50 ? "bg-budget-green" : percentage < 80 ? "bg-yellow-500" : "bg-budget-red";

  return (
    <div className="px-4 pt-6 space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-muted-foreground text-sm">{t("dashboard.hello", { name: activeProfile.display_name })}</p>
          <h1 className="text-xl font-bold text-foreground">
            {range.preset === "thisMonth"
              ? new Date().toLocaleDateString(i18n.language, { month: "long", year: "numeric" })
              : t(`range.${range.preset}` as any, { defaultValue: t("range.custom") })}
          </h1>
        </div>
        <ProfileAvatar name={activeProfile.display_name} color={activeProfile.avatar_color} />
      </div>

      <div className="flex items-center justify-between gap-2">
        <BudgetSwitcher />
        <DateRangePicker range={range} onPreset={setPreset} onCustom={setCustom} />
      </div>

      <button
        onClick={() => setShowLeft((s) => !s)}
        className="bg-card rounded-2xl p-5 space-y-4 w-full text-left hover:bg-card/80 transition-colors"
        aria-label={showLeft ? t("dashboard.showSpent") : t("dashboard.showLeft")}
      >
        <div className="flex justify-between items-end">
          <div>
            <p className="text-muted-foreground text-xs uppercase tracking-wide">
              {showLeft ? t("dashboard.left") : t("dashboard.spent")}
            </p>
            <p className={`text-3xl font-bold ${showLeft ? "text-budget-green" : "text-foreground"}`}>
              {formatMoney(showLeft ? remaining : totalSpent, currency)}
            </p>
          </div>
          {isCurrentMonth && (
            <p className="text-muted-foreground text-sm">{t("common.of")} {formatMoney(limit, currency)}</p>
          )}
        </div>
        {isCurrentMonth && (
          <>
            <div className="h-3 bg-secondary rounded-full overflow-hidden">
              <div
                className={`h-full ${progressColor} rounded-full transition-all duration-500`}
                style={{ width: `${percentage}%` }}
              />
            </div>
            <p className="text-xs text-muted-foreground">{t("dashboard.ofBudget", { percent: percentage.toFixed(0) })}</p>
          </>
        )}
      </button>

      {expectedIncome > 0 && isCurrentMonth && (
        <p className="text-xs text-muted-foreground text-center">
          {t("dashboard.expectedThisMonth")}{" "}
          <span className="text-budget-green font-semibold">{formatMoney(expectedIncome, currency)}</span>
        </p>
      )}

      {categories.filter((c) => c.type === "expense").length > 0 && (
        <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
          {categories
            .filter((c) => c.type === "expense")
            .map((cat) => (
              <div key={cat.id} className="flex items-center gap-2 bg-card rounded-full px-4 py-2 shrink-0">
                <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: cat.color }} />
                <span className="text-xs text-foreground whitespace-nowrap">{cat.name}</span>
                <span className="text-xs text-muted-foreground">
                  {formatMoney(categorySpending[cat.id] || 0, currency)}
                </span>
              </div>
            ))}
        </div>
      )}

      <div>
        <h2 className="text-sm font-semibold text-foreground mb-3">{t("dashboard.recentTransactions")}</h2>
        {recent.length === 0 ? (
          <p className="text-muted-foreground text-sm text-center py-8">{t("dashboard.noTransactions")}</p>
        ) : (
          <div className="space-y-2">
            {recent.map((txn) => (
              <button
                key={txn.id}
                onClick={() => navigate(`/edit/${txn.id}`)}
                className="w-full bg-card rounded-xl p-4 flex items-center justify-between text-left hover:bg-card/80 active:scale-[0.99] transition-all"
              >
                <div className="flex items-center gap-3">
                  <div
                    className="w-10 h-10 rounded-full flex items-center justify-center"
                    style={{ backgroundColor: txn.category?.color + "20" }}
                  >
                    <div className="w-3 h-3 rounded-full" style={{ backgroundColor: txn.category?.color }} />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-foreground">{txn.description || txn.category?.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {txn.member?.display_name} · {formatDate(txn.date, i18n.language)}
                    </p>
                  </div>
                </div>
                <span
                  className={`text-sm font-semibold ${
                    txn.category?.type === "income" ? "text-budget-green" : "text-budget-red"
                  }`}
                >
                  {txn.category?.type === "income" ? "+" : "−"}
                  {formatMoney(txn.amount, currency)}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>

      <button
        onClick={() => navigate("/add")}
        className="fixed bottom-20 right-4 w-14 h-14 rounded-full bg-primary text-primary-foreground shadow-lg flex items-center justify-center hover:bg-primary/90 active:scale-95 transition-transform"
      >
        <Plus className="w-6 h-6" />
      </button>
    </div>
  );
};

export default Dashboard;
