import { useState } from "react";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { AmountInput } from "@/components/AmountInput";
import { useTranslation } from "react-i18next";
import { supabase } from "@/integrations/supabase/client";
import { useProfile } from "@/contexts/ProfileContext";
import { toast } from "@/hooks/use-toast";
import { formatMoney } from "@/lib/money";

const COLORS = ["#4CAF50", "#3B82F6", "#8B5CF6", "#F97316", "#EC4899", "#14B8A6"];

interface Props {
  trigger: React.ReactNode;
  monthlyIncome: number;
  onAdded: () => void;
  defaults?: { name?: string; type?: "percentage" | "fixed"; value?: number };
}

const SavingsGoalSheet: React.FC<Props> = ({ trigger, monthlyIncome, onAdded, defaults }) => {
  const { budgetId, currency } = useProfile();
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState(defaults?.name || "");
  const [type, setType] = useState<"percentage" | "fixed">(defaults?.type || "percentage");
  const [percent, setPercent] = useState<number[]>([defaults?.type === "percentage" ? defaults.value || 10 : 10]);
  const [fixed, setFixed] = useState(defaults?.type === "fixed" ? String(defaults?.value ?? "") : "");
  const [color, setColor] = useState(COLORS[0]);
  const [saving, setSaving] = useState(false);

  const reset = () => {
    setName(defaults?.name || "");
    setType(defaults?.type || "percentage");
    setPercent([defaults?.type === "percentage" ? defaults.value || 10 : 10]);
    setFixed(defaults?.type === "fixed" ? String(defaults?.value ?? "") : "");
    setColor(COLORS[0]);
  };

  const save = async () => {
    if (!budgetId || !name) return;
    const value = type === "percentage" ? percent[0] : parseFloat(fixed);
    if (!value || isNaN(value)) return;
    setSaving(true);
    const { error } = await supabase.from("savings_goals").insert({
      budget_id: budgetId, name, type, value, color, current_amount: 0,
    });
    setSaving(false);
    if (error) toast({ title: t("auth.error"), description: error.message, variant: "destructive" });
    else {
      reset();
      setOpen(false);
      onAdded();
    }
  };

  const previewAmount = (percent[0] / 100) * monthlyIncome;

  return (
    <Sheet open={open} onOpenChange={(o) => { setOpen(o); if (!o) reset(); }}>
      <SheetTrigger asChild>{trigger}</SheetTrigger>
      <SheetContent side="bottom" className="bg-card">
        <SheetHeader>
          <SheetTitle>{t("savings.addGoal")}</SheetTitle>
        </SheetHeader>
        <div className="space-y-4 mt-4">
          <div>
            <p className="text-xs text-muted-foreground mb-1">{t("savings.goalName")}</p>
            <Input value={name} onChange={(e) => setName(e.target.value)} className="bg-secondary border-border h-12" />
          </div>
          <div className="flex bg-secondary rounded-xl p-1">
            {(["percentage", "fixed"] as const).map((tp) => (
              <button
                key={tp}
                onClick={() => setType(tp)}
                className={`flex-1 py-2 rounded-lg text-sm font-medium transition-colors ${
                  type === tp ? "bg-primary text-primary-foreground" : "text-muted-foreground"
                }`}
              >
                {tp === "percentage" ? "%" : t("budget.autoSavingsFixed")}
              </button>
            ))}
          </div>
          {type === "percentage" ? (
            <div>
              <div className="flex justify-between mb-2">
                <p className="text-xs text-muted-foreground">{percent[0]}% {t("common.of")} {t("savings.income").toLowerCase()}</p>
                <p className="text-xs text-foreground">= {formatMoney(previewAmount, currency)}</p>
              </div>
              <Slider min={1} max={50} step={1} value={percent} onValueChange={setPercent} />
            </div>
          ) : (
            <div>
              <p className="text-xs text-muted-foreground mb-1">{t("transaction.amount")}</p>
              <AmountInput value={fixed} onValueChange={setFixed} className="bg-secondary border-border h-12" />
            </div>
          )}
          <div>
            <p className="text-xs text-muted-foreground mb-2">{t("budget.color")}</p>
            <div className="flex gap-2">
              {COLORS.map((c) => (
                <button
                  key={c}
                  onClick={() => setColor(c)}
                  className={`w-8 h-8 rounded-full border-2 transition-transform ${color === c ? "border-foreground scale-110" : "border-transparent"}`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
          </div>
          <Button onClick={save} disabled={saving || !name} className="w-full h-12">
            {saving ? t("common.saving") : t("savings.addGoal")}
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
};

export default SavingsGoalSheet;
