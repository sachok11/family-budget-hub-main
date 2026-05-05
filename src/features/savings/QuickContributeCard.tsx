import { useState } from "react";
import { Tables } from "@/integrations/supabase/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ArrowDownToLine } from "lucide-react";
import { useTranslation } from "react-i18next";
import { formatMoney } from "@/lib/money";
import { supabase } from "@/integrations/supabase/client";
import { useProfile } from "@/contexts/ProfileContext";
import { toast } from "@/hooks/use-toast";

type Goal = Tables<"savings_goals">;

interface Props {
  goals: Goal[];
  currency: string;
  remaining: number;
  onContributed: () => void;
}

const QuickContributeCard = ({ goals, currency, remaining, onContributed }: Props) => {
  const { t } = useTranslation();
  const { budgetId, activeProfile } = useProfile();
  const [goalId, setGoalId] = useState<string>(goals[0]?.id || "");
  const [amount, setAmount] = useState("");
  const [busy, setBusy] = useState(false);

  if (goals.length === 0) return null;

  const submit = async () => {
    const amt = parseFloat(amount);
    if (!amt || amt <= 0 || isNaN(amt)) {
      toast({ title: t("auth.error"), description: t("savings.invalidAmount"), variant: "destructive" });
      return;
    }
    if (amt > remaining) {
      toast({ title: t("auth.error"), description: t("savings.insufficientFunds"), variant: "destructive" });
      return;
    }
    const goal = goals.find((g) => g.id === (goalId || goals[0]?.id));
    if (!goal || !budgetId || !activeProfile) return;

    setBusy(true);

    // Find or create a "Savings" expense category to keep balance consistent
    let { data: cat } = await supabase
      .from("categories")
      .select("id")
      .eq("budget_id", budgetId)
      .eq("type", "expense")
      .ilike("name", "Savings")
      .maybeSingle();
    if (!cat) {
      const { data: newCat, error: catErr } = await supabase
        .from("categories")
        .insert({ budget_id: budgetId, name: "Savings", type: "expense", color: "#4CAF50", icon: "piggy-bank" })
        .select("id")
        .single();
      if (catErr || !newCat) {
        setBusy(false);
        toast({ title: t("auth.error"), description: catErr?.message, variant: "destructive" });
        return;
      }
      cat = newCat;
    }

    const tag = `[savings:${goal.id}]`;
    const { error: txErr } = await supabase.from("transactions").insert({
      budget_id: budgetId,
      member_id: activeProfile.id,
      category_id: cat.id,
      amount: amt,
      description: `${goal.name} ${tag}`,
    });
    if (txErr) {
      setBusy(false);
      toast({ title: t("auth.error"), description: txErr.message, variant: "destructive" });
      return;
    }

    const { error: gErr } = await supabase
      .from("savings_goals")
      .update({ current_amount: Number(goal.current_amount) + amt })
      .eq("id", goal.id);

    setBusy(false);
    if (gErr) {
      toast({ title: t("auth.error"), description: gErr.message, variant: "destructive" });
      return;
    }
    setAmount("");
    toast({ title: t("savings.contributed"), description: `${formatMoney(amt, currency)} → ${goal.name}` });
    onContributed();
  };

  return (
    <div className="bg-card rounded-2xl p-5 space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <ArrowDownToLine className="w-4 h-4 text-primary" />
          <p className="text-sm font-semibold text-foreground">{t("savings.quickContribute")}</p>
        </div>
        <p className="text-[11px] text-muted-foreground">
          {t("savings.available")}:{" "}
          <span className={remaining > 0 ? "text-budget-green" : "text-budget-red"}>
            {formatMoney(remaining, currency)}
          </span>
        </p>
      </div>

      <div className="flex gap-2 flex-wrap">
        {goals.map((g) => (
          <button
            key={g.id}
            onClick={() => setGoalId(g.id)}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-full border text-xs transition-colors ${
              (goalId || goals[0]?.id) === g.id
                ? "border-primary bg-primary/10 text-foreground"
                : "border-border text-muted-foreground"
            }`}
          >
            <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: g.color }} />
            {g.name}
          </button>
        ))}
      </div>

      <div className="flex gap-2">
        <Input
          type="number"
          step="0.01"
          placeholder={t("transaction.amount")}
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          className="bg-secondary border-border h-11"
        />
        <Button onClick={submit} disabled={busy || !amount} className="h-11 px-5">
          {busy ? t("common.saving") : t("savings.contribute")}
        </Button>
      </div>
    </div>
  );
};

export default QuickContributeCard;
