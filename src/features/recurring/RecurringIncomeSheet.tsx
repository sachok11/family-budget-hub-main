import { useEffect, useState } from "react";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { AmountInput } from "@/components/AmountInput";
import { useTranslation } from "react-i18next";
import { supabase } from "@/integrations/supabase/client";
import { useProfile } from "@/contexts/ProfileContext";
import { Tables } from "@/integrations/supabase/types";
import { toast } from "@/hooks/use-toast";
import { useSavingsGoals } from "@/features/savings/useSavings";

type Kind = "none" | "fixed" | "percent";

interface Props {
  members: Tables<"family_members">[];
  trigger: React.ReactNode;
  onAdded: () => void;
}

const RecurringIncomeSheet: React.FC<Props> = ({ members, trigger, onAdded }) => {
  const { budgetId } = useProfile();
  const { t } = useTranslation();
  const { goals } = useSavingsGoals(budgetId);
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [amount, setAmount] = useState("");
  const [day, setDay] = useState("1");
  const [memberId, setMemberId] = useState(members[0]?.id || "");
  const [autoKind, setAutoKind] = useState<Kind>("none");
  const [autoValue, setAutoValue] = useState("");
  const [autoGoalId, setAutoGoalId] = useState<string>("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!autoGoalId && goals.length) setAutoGoalId(goals[0].id);
  }, [goals, autoGoalId]);

  const reset = () => {
    setName(""); setAmount(""); setDay("1");
    setMemberId(members[0]?.id || "");
    setAutoKind("none"); setAutoValue(""); setAutoGoalId(goals[0]?.id || "");
  };

  const save = async () => {
    if (!budgetId || !name || !amount || !memberId) return;
    if (autoKind !== "none" && (!autoValue || !autoGoalId)) {
      toast({ title: t("auth.error"), description: t("budget.autoSavingsValue"), variant: "destructive" });
      return;
    }
    setSaving(true);
    const { error } = await supabase.from("recurring_income").insert({
      budget_id: budgetId,
      member_id: memberId,
      name,
      amount: parseFloat(amount),
      day_of_month: Math.max(1, Math.min(31, parseInt(day) || 1)),
      is_active: true,
      autosave_kind: autoKind,
      autosave_value: autoKind === "none" ? 0 : parseFloat(autoValue) || 0,
      autosave_goal_id: autoKind === "none" ? null : autoGoalId,
    });
    setSaving(false);
    if (error) {
      toast({ title: t("auth.error"), description: error.message, variant: "destructive" });
    } else {
      reset();
      setOpen(false);
      onAdded();
    }
  };

  return (
    <Sheet open={open} onOpenChange={(o) => { setOpen(o); if (!o) reset(); else setMemberId(members[0]?.id || ""); }}>
      <SheetTrigger asChild>{trigger}</SheetTrigger>
      <SheetContent side="bottom" className="bg-card max-h-[90vh] overflow-y-auto">
        <SheetHeader>
          <SheetTitle>{t("budget.addIncome")}</SheetTitle>
        </SheetHeader>
        <div className="space-y-4 mt-4">
          <div>
            <p className="text-xs text-muted-foreground mb-1">{t("budget.incomeName")}</p>
            <Input value={name} onChange={(e) => setName(e.target.value)} className="bg-secondary border-border h-12" />
          </div>
          <div>
            <p className="text-xs text-muted-foreground mb-1">{t("transaction.amount")}</p>
            <AmountInput value={amount} onValueChange={setAmount} className="bg-secondary border-border h-12" />
          </div>
          <div>
            <p className="text-xs text-muted-foreground mb-1">{t("budget.dayOfMonth")} (1–31)</p>
            <Input type="number" min={1} max={31} value={day} onChange={(e) => setDay(e.target.value)} className="bg-secondary border-border h-12" />
          </div>
          <div>
            <p className="text-xs text-muted-foreground mb-2">{t("members.member")}</p>
            <div className="flex gap-2 flex-wrap">
              {members.map((m) => (
                <button
                  key={m.id}
                  onClick={() => setMemberId(m.id)}
                  className={`flex items-center gap-2 px-3 py-2 rounded-full border text-sm transition-colors ${
                    memberId === m.id ? "border-primary bg-primary/10 text-foreground" : "border-border text-muted-foreground"
                  }`}
                >
                  <div className="w-3 h-3 rounded-full" style={{ backgroundColor: m.avatar_color }} />
                  {m.display_name}
                </button>
              ))}
            </div>
          </div>

          <div className="border-t border-border pt-4 space-y-3">
            <p className="text-sm font-semibold text-foreground">{t("budget.autoSavings")}</p>
            <div className="flex bg-secondary rounded-xl p-1">
              {(["none", "fixed", "percent"] as Kind[]).map((k) => (
                <button
                  key={k}
                  onClick={() => setAutoKind(k)}
                  className={`flex-1 py-2 rounded-lg text-xs font-medium transition-colors ${
                    autoKind === k ? "bg-primary text-primary-foreground" : "text-muted-foreground"
                  }`}
                >
                  {k === "none" ? t("budget.autoSavingsNone") : k === "fixed" ? t("budget.autoSavingsFixed") : t("budget.autoSavingsPercent")}
                </button>
              ))}
            </div>
            {autoKind !== "none" && (
              <>
                <div>
                  <p className="text-xs text-muted-foreground mb-1">
                    {autoKind === "percent" ? "%" : t("transaction.amount")}
                  </p>
                  <AmountInput value={autoValue} onValueChange={setAutoValue} className="bg-secondary border-border h-12" />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground mb-2">{t("budget.savingsGoal")}</p>
                  {goals.length === 0 ? (
                    <p className="text-xs text-budget-red">{t("savings.addGoal")}</p>
                  ) : (
                    <div className="flex gap-2 flex-wrap">
                      {goals.map((g) => (
                        <button
                          key={g.id}
                          onClick={() => setAutoGoalId(g.id)}
                          className={`flex items-center gap-2 px-3 py-2 rounded-full border text-sm transition-colors ${
                            autoGoalId === g.id ? "border-primary bg-primary/10 text-foreground" : "border-border text-muted-foreground"
                          }`}
                        >
                          <div className="w-3 h-3 rounded-full" style={{ backgroundColor: g.color }} />
                          {g.name}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </>
            )}
          </div>

          <Button onClick={save} disabled={saving || !name || !amount || !memberId} className="w-full h-12">
            {saving ? t("common.saving") : t("common.add")}
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
};

export default RecurringIncomeSheet;
