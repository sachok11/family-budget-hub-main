import { Tables } from "@/integrations/supabase/types";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Trash2, Plus, PiggyBank } from "lucide-react";
import { useTranslation } from "react-i18next";
import { formatMoney } from "@/lib/money";
import { handle } from "@/lib/handle";
import { supabase } from "@/integrations/supabase/client";
import RecurringIncomeSheet from "@/features/recurring/RecurringIncomeSheet";

type Recurring = Tables<"recurring_income">;
type Member = Tables<"family_members">;

interface Props {
  recurring: Recurring[];
  members: Member[];
  currency: string;
  isOwner: boolean;
  onChanged: () => void;
}

const RecurringIncomeSection = ({ recurring, members, currency, onChanged }: Props) => {
  const { t } = useTranslation();
  const memberById = (id: string) => members.find((m) => m.id === id);

  const toggle = (r: Recurring) =>
    handle(
      supabase.from("recurring_income").update({ is_active: !r.is_active }).eq("id", r.id),
      { onSuccess: onChanged },
    );

  const remove = (id: string) =>
    handle(supabase.from("recurring_income").delete().eq("id", id), { onSuccess: onChanged });

  const autosaveLabel = (r: Recurring) => {
    if (!r.autosave_kind || r.autosave_kind === "none") return null;
    const v = Number(r.autosave_value);
    return r.autosave_kind === "percent" ? `${v}%` : formatMoney(v, currency);
  };

  return (
    <div className="space-y-2">
      <p className="text-sm font-semibold text-foreground">{t("budget.recurringIncome")}</p>
      {recurring.map((r) => {
        const m = memberById(r.member_id);
        const auto = autosaveLabel(r);
        return (
          <div key={r.id} className="bg-card rounded-xl p-3 flex items-center gap-3">
            {m && <div className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: m.avatar_color }} />}
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-foreground truncate">{r.name}</p>
              <p className="text-xs text-muted-foreground">
                {formatMoney(r.amount, currency)} · {t("budget.dayOfMonth")} {r.day_of_month}
                {m ? ` · ${m.display_name}` : ""}
              </p>
              {auto && (
                <p className="text-[11px] text-budget-green flex items-center gap-1 mt-0.5">
                  <PiggyBank className="w-3 h-3" /> {auto}
                </p>
              )}
            </div>
            <Switch checked={r.is_active} onCheckedChange={() => toggle(r)} />
            <button onClick={() => remove(r.id)} className="text-muted-foreground hover:text-destructive p-1">
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        );
      })}
      {members.length > 0 && (
        <RecurringIncomeSheet
          members={members}
          onAdded={onChanged}
          trigger={
            <Button variant="outline" className="w-full h-11">
              <Plus className="w-4 h-4 mr-2" /> {t("budget.addIncome")}
            </Button>
          }
        />
      )}
    </div>
  );
};

export default RecurringIncomeSection;
