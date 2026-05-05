import { useProfile } from "@/contexts/ProfileContext";
import { currencySymbol } from "@/lib/money";

const BudgetSwitcher = () => {
  const { budgets, budgetId, setBudgetId } = useProfile();
  if (budgets.length <= 1) return null;
  return (
    <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide -mx-4 px-4">
      {budgets.map((b) => {
        const active = b.id === budgetId;
        return (
          <button
            key={b.id}
            onClick={() => setBudgetId(b.id)}
            className={`shrink-0 px-4 py-2 rounded-full text-xs font-medium border transition-colors ${
              active ? "bg-primary text-primary-foreground border-primary" : "bg-card text-muted-foreground border-border"
            }`}
          >
            {currencySymbol(b.currency)} {b.name}
          </button>
        );
      })}
    </div>
  );
};

export default BudgetSwitcher;
