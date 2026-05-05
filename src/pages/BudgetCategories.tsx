import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useProfile } from "@/contexts/ProfileContext";
import { handle } from "@/lib/handle";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import { useCategories } from "@/features/categories/useCategories";
import { useFamilyMembers } from "@/features/members/useFamilyMembers";
import { useRecurringIncome } from "@/features/recurring/useRecurringIncome";
import BudgetList from "@/features/budget/BudgetList";
import NewBudgetForm from "@/features/budget/NewBudgetForm";
import MonthlyLimitCard from "@/features/budget/MonthlyLimitCard";
import RecurringIncomeSection from "@/features/recurring/RecurringIncomeSection";
import CategoriesSection from "@/features/categories/CategoriesSection";
import ProfileSwitchButton from "@/components/shared/ProfileSwitchButton";
import LanguageSwitcher from "@/components/shared/LanguageSwitcher";
import { useState } from "react";

const BudgetCategories = () => {
  const { t } = useTranslation();
  const { budgetId, isOwner, familyId, budgets, refreshBudgets, currency, setBudgetId } = useProfile();
  const { categories, refresh: refreshCategories } = useCategories(budgetId);
  const { members } = useFamilyMembers(familyId);
  const { recurring, refresh: refreshRecurring } = useRecurringIncome(budgetId);
  const [showNewBudget, setShowNewBudget] = useState(false);

  const deleteBudget = async (id: string) => {
    if (budgets.length <= 1) {
      toast({ title: t("budget.cannotDelete"), description: t("budget.needOneBudget"), variant: "destructive" });
      return;
    }
    const ok = await handle(supabase.from("budgets").delete().eq("id", id), {
      onSuccess: refreshBudgets,
    });
    if (ok && budgetId === id) {
      setBudgetId(budgets.find((b) => b.id !== id)?.id || null);
    }
  };

  return (
    <div className="px-4 pt-6 space-y-6 pb-4">
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-xl font-bold text-foreground">{t("budget.title")}</h1>
        <div className="flex items-center gap-2">
          <LanguageSwitcher />
          <ProfileSwitchButton />
        </div>
      </div>

      <BudgetList
        budgets={budgets}
        budgetId={budgetId}
        isOwner={isOwner}
        onSelect={setBudgetId}
        onDelete={deleteBudget}
        onToggleNew={() => setShowNewBudget((s) => !s)}
        showNew={showNewBudget}
        newBudgetForm={
          <NewBudgetForm
            onCreated={(id) => {
              setShowNewBudget(false);
              setBudgetId(id);
            }}
          />
        }
      />

      <MonthlyLimitCard />

      <RecurringIncomeSection
        recurring={recurring}
        members={members}
        currency={currency}
        isOwner={isOwner}
        onChanged={refreshRecurring}
      />

      {budgetId && (
        <CategoriesSection
          budgetId={budgetId}
          categories={categories}
          isOwner={isOwner}
          onChanged={refreshCategories}
        />
      )}
    </div>
  );
};

export default BudgetCategories;
