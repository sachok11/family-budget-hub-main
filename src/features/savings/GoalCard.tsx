import { Tables } from "@/integrations/supabase/types";
import { Trash2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { formatMoney } from "@/lib/money";
import { targetForGoal } from "./savingsMath";
import SavingsRing from "./SavingsRing";

type Goal = Tables<"savings_goals">;

interface Props {
  goal: Goal;
  monthlyIncome: number;
  currency: string;
  isOwner: boolean;
  onDelete: (id: string) => void;
}

const GoalCard = ({ goal, monthlyIncome, currency, onDelete }: Props) => {
  const { t } = useTranslation();
  const target = targetForGoal(goal, monthlyIncome);
  const percent = target > 0 ? (Number(goal.current_amount) / target) * 100 : 0;
  return (
    <div className="bg-card rounded-2xl p-4 flex items-center gap-4">
      <SavingsRing percent={percent} color={goal.color} />
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-foreground truncate">{goal.name}</p>
        <p className="text-[11px] text-muted-foreground mt-0.5">
          {goal.type === "percentage"
            ? `${goal.value}% ${t("common.of")} ${t("savings.income").toLowerCase()}`
            : `${formatMoney(goal.value, currency)} / mo`}
        </p>
        <p className="text-xs text-foreground mt-1">
          {formatMoney(goal.current_amount, currency)}{" "}
          <span className="text-muted-foreground">/ {formatMoney(target, currency)}</span>
        </p>
      </div>
      <button onClick={() => onDelete(goal.id)} className="text-muted-foreground hover:text-destructive">
        <Trash2 className="w-4 h-4" />
      </button>
    </div>
  );
};

export default GoalCard;
