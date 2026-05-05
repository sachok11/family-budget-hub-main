import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useProfile } from "@/contexts/ProfileContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AmountInput } from "@/components/AmountInput";
import { useTranslation } from "react-i18next";
import { currencySymbol } from "@/lib/money";
import CurrencyPicker from "./CurrencyPicker";

interface Props {
  onCreated: (id: string) => void;
}

const NewBudgetForm = ({ onCreated }: Props) => {
  const { familyId, refreshBudgets } = useProfile();
  const { t } = useTranslation();
  const [name, setName] = useState("");
  const [limit, setLimit] = useState("3000");
  const [curr, setCurr] = useState("USD");

  const create = async () => {
    if (!familyId || !name) return;
    const { data, error } = await supabase
      .from("budgets")
      .insert({
        family_id: familyId,
        name,
        monthly_limit: parseFloat(limit) || 0,
        currency: curr,
      })
      .select()
      .single();
    if (error || !data) return;
    await supabase.from("categories").insert([
      { budget_id: data.id, name: "Income", type: "income", color: "#4CAF50", icon: "trending-up" },
      { budget_id: data.id, name: "General", type: "expense", color: "#f44336", icon: "shopping-bag" },
    ]);
    setName("");
    setLimit("3000");
    setCurr("USD");
    await refreshBudgets();
    onCreated(data.id);
  };

  return (
    <div className="bg-card rounded-2xl p-4 space-y-3">
      <Input
        placeholder={t("budget.newBudget")}
        value={name}
        onChange={(e) => setName(e.target.value)}
        className="bg-secondary border-border h-11"
      />
      <div className="flex gap-2">
        <AmountInput
          value={limit}
          onValueChange={setLimit}
          placeholder="3000"
          className="bg-secondary border-border h-11 flex-1"
        />
        <CurrencyPicker
          value={curr}
          onChange={setCurr}
          trigger={
            <Button variant="outline" className="h-11">
              {currencySymbol(curr)} {curr}
            </Button>
          }
        />
      </div>
      <Button onClick={create} disabled={!name} className="w-full h-10">
        {t("common.add")}
      </Button>
    </div>
  );
};

export default NewBudgetForm;
