import { useEffect, useState } from "react";
import { Tables } from "@/integrations/supabase/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Plus, Trash2, PiggyBank, Pencil, Check, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { formatMoney } from "@/lib/money";
import { handle } from "@/lib/handle";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";

type Recurring = Tables<"recurring_income">;
type Goal = Tables<"savings_goals">;
type Kind = "none" | "fixed" | "percent";

interface Props {
  recurring: Recurring[];
  goals: Goal[];
  currency: string;
  onChanged: () => void;
}

const AutoFromIncomeSection = ({ recurring, goals, currency, onChanged }: Props) => {
  const { t } = useTranslation();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [kind, setKind] = useState<Kind>("none");
  const [value, setValue] = useState("");
  const [goalId, setGoalId] = useState<string>("");

  const startEdit = (r: Recurring) => {
    setEditingId(r.id);
    setKind((r.autosave_kind as Kind) || "none");
    setValue(String(r.autosave_value ?? ""));
    setGoalId(r.autosave_goal_id || goals[0]?.id || "");
  };

  const cancel = () => {
    setEditingId(null);
    setKind("none");
    setValue("");
    setGoalId("");
  };

  const saveRule = async () => {
    if (!editingId) return;
    if (kind !== "none" && (!value || !goalId)) {
      toast({ title: t("auth.error"), description: t("budget.autoSavingsValue"), variant: "destructive" });
      return;
    }
    const ok = await handle(
      supabase
        .from("recurring_income")
        .update({
          autosave_kind: kind,
          autosave_value: kind === "none" ? 0 : parseFloat(value) || 0,
          autosave_goal_id: kind === "none" ? null : goalId,
        })
        .eq("id", editingId),
      { onSuccess: onChanged },
    );
    if (ok) cancel();
  };

  const clearRule = (r: Recurring) =>
    handle(
      supabase
        .from("recurring_income")
        .update({ autosave_kind: "none", autosave_value: 0, autosave_goal_id: null })
        .eq("id", r.id),
      { onSuccess: onChanged },
    );

  const goalById = (id: string | null) => goals.find((g) => g.id === id);

  const previewAmount = (r: Recurring) => {
    if (!r.autosave_kind || r.autosave_kind === "none") return 0;
    return r.autosave_kind === "percent"
      ? (Number(r.autosave_value) / 100) * Number(r.amount)
      : Math.min(Number(r.autosave_value), Number(r.amount));
  };

  if (recurring.length === 0) return null;

  return (
    <div className="bg-card rounded-2xl p-5 space-y-3">
      <div className="flex items-center gap-2">
        <PiggyBank className="w-4 h-4 text-budget-green" />
        <p className="text-sm font-semibold text-foreground">{t("savings.autoFromIncome")}</p>
      </div>
      <p className="text-xs text-muted-foreground">{t("savings.autoFromIncomeDesc")}</p>

      <div className="space-y-2">
        {recurring.map((r) => {
          const g = goalById(r.autosave_goal_id);
          const isEditing = editingId === r.id;
          const auto = previewAmount(r);

          return (
            <div key={r.id} className="bg-secondary rounded-xl p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-foreground truncate">{r.name}</p>
                  <p className="text-[11px] text-muted-foreground">
                    {formatMoney(r.amount, currency)} · {t("budget.dayOfMonth")} {r.day_of_month}
                  </p>
                </div>
                {!isEditing && (
                  <button onClick={() => startEdit(r)} className="text-muted-foreground hover:text-foreground p-1">
                    <Pencil className="w-4 h-4" />
                  </button>
                )}
              </div>

              {!isEditing ? (
                r.autosave_kind && r.autosave_kind !== "none" && g ? (
                  <div className="flex items-center justify-between bg-card rounded-lg px-3 py-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: g.color }} />
                      <p className="text-xs text-foreground truncate">
                        {r.autosave_kind === "percent" ? `${r.autosave_value}%` : formatMoney(r.autosave_value, currency)}
                        {" → "}
                        {g.name}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-[11px] text-budget-green">≈ {formatMoney(auto, currency)}</span>
                      <button onClick={() => clearRule(r)} className="text-muted-foreground hover:text-destructive">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    onClick={() => startEdit(r)}
                    className="w-full text-left text-xs text-muted-foreground hover:text-foreground px-3 py-2 rounded-lg border border-dashed border-border flex items-center gap-2"
                  >
                    <Plus className="w-3.5 h-3.5" /> {t("savings.addAutoRule")}
                  </button>
                )
              ) : (
                <div className="space-y-2">
                  <div className="flex bg-card rounded-lg p-1">
                    {(["none", "fixed", "percent"] as Kind[]).map((k) => (
                      <button
                        key={k}
                        onClick={() => setKind(k)}
                        className={`flex-1 py-1.5 rounded-md text-[11px] font-medium transition-colors ${
                          kind === k ? "bg-primary text-primary-foreground" : "text-muted-foreground"
                        }`}
                      >
                        {k === "none"
                          ? t("budget.autoSavingsNone")
                          : k === "fixed"
                          ? t("budget.autoSavingsFixed")
                          : t("budget.autoSavingsPercent")}
                      </button>
                    ))}
                  </div>
                  {kind !== "none" && (
                    <>
                      <Input
                        type="number"
                        step="0.01"
                        placeholder={kind === "percent" ? "%" : currency}
                        value={value}
                        onChange={(e) => setValue(e.target.value)}
                        className="bg-card border-border h-10 text-sm"
                      />
                      {goals.length === 0 ? (
                        <p className="text-xs text-budget-red">{t("savings.addGoal")}</p>
                      ) : (
                        <div className="flex gap-1.5 flex-wrap">
                          {goals.map((g) => (
                            <button
                              key={g.id}
                              onClick={() => setGoalId(g.id)}
                              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-full border text-xs transition-colors ${
                                goalId === g.id
                                  ? "border-primary bg-primary/10 text-foreground"
                                  : "border-border text-muted-foreground"
                              }`}
                            >
                              <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: g.color }} />
                              {g.name}
                            </button>
                          ))}
                        </div>
                      )}
                    </>
                  )}
                  <div className="flex gap-2">
                    <Button onClick={saveRule} size="sm" className="flex-1 h-9">
                      <Check className="w-3.5 h-3.5 mr-1" /> {t("common.save")}
                    </Button>
                    <Button onClick={cancel} size="sm" variant="outline" className="h-9">
                      <X className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default AutoFromIncomeSection;
