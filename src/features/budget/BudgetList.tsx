import { Tables } from "@/integrations/supabase/types";
import { Button } from "@/components/ui/button";
import { Trash2, Check, X, Pencil } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Input } from "@/components/ui/input";
import { formatMoney } from "@/lib/money";
import { handle } from "@/lib/handle";
import { supabase } from "@/integrations/supabase/client";
import { useProfile } from "@/contexts/ProfileContext";

type Budget = Tables<"budgets">;

interface Props {
  budgets: Budget[];
  budgetId: string | null;
  isOwner: boolean;
  onSelect: (id: string) => void;
  onDelete: (id: string) => void;
  onToggleNew: () => void;
  showNew: boolean;
  newBudgetForm: React.ReactNode;
}

const BudgetList = ({
  budgets,
  budgetId,
  onSelect,
  onDelete,
  onToggleNew,
  showNew,
  newBudgetForm,
}: Props) => {
  const { t } = useTranslation();
  const { refreshBudgets } = useProfile();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");

  const startEdit = (b: Budget) => {
    setEditingId(b.id);
    setEditName(b.name);
  };

  const saveEdit = async () => {
    if (!editingId || !editName.trim()) return setEditingId(null);
    await handle(supabase.from("budgets").update({ name: editName.trim() }).eq("id", editingId), {
      onSuccess: refreshBudgets,
    });
    setEditingId(null);
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <p className="text-sm font-semibold text-foreground">{t("budget.title")}</p>
        <button onClick={onToggleNew} className="text-xs text-primary">
          {showNew ? t("common.cancel") : `+ ${t("budget.newBudget")}`}
        </button>
      </div>
      {budgets.map((b) => (
        <div
          key={b.id}
          className={`bg-card rounded-xl p-3 flex items-center justify-between gap-2 ${
            b.id === budgetId ? "ring-1 ring-primary" : ""
          }`}
        >
          {editingId === b.id ? (
            <Input
              autoFocus
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && saveEdit()}
              className="h-8 bg-secondary border-border text-sm flex-1"
            />
          ) : (
            <button onClick={() => onSelect(b.id)} className="flex-1 text-left min-w-0">
              <p className="text-sm font-medium text-foreground truncate">{b.name}</p>
              <p className="text-xs text-muted-foreground">{formatMoney(b.monthly_limit, b.currency)} / mo</p>
            </button>
          )}
          <div className="flex items-center gap-1 shrink-0">
            {editingId === b.id ? (
              <>
                <button onClick={saveEdit} className="text-budget-green p-1"><Check className="w-4 h-4" /></button>
                <button onClick={() => setEditingId(null)} className="text-muted-foreground p-1"><X className="w-4 h-4" /></button>
              </>
            ) : (
              <button onClick={() => startEdit(b)} className="text-muted-foreground hover:text-foreground p-1">
                <Pencil className="w-4 h-4" />
              </button>
            )}
            {budgets.length > 1 && editingId !== b.id && (
              <button onClick={() => onDelete(b.id)} className="text-muted-foreground hover:text-destructive p-1">
                <Trash2 className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      ))}
      {showNew && newBudgetForm}
    </div>
  );
};

export default BudgetList;
