import { useState } from "react";
import { Tables } from "@/integrations/supabase/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Plus, Trash2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { handle } from "@/lib/handle";
import { supabase } from "@/integrations/supabase/client";
import ColorSwatch from "@/components/shared/ColorSwatch";

type Category = Tables<"categories">;

const COLORS = ["#4CAF50", "#f44336", "#3B82F6", "#8B5CF6", "#F97316", "#EC4899", "#14B8A6", "#EAB308"];

interface Props {
  budgetId: string;
  categories: Category[];
  isOwner: boolean;
  onChanged: () => void;
}

const CategoriesSection = ({ budgetId, categories, onChanged }: Props) => {
  const { t } = useTranslation();
  const [filterType, setFilterType] = useState<"expense" | "income">("expense");
  const [showAdd, setShowAdd] = useState(false);
  const [name, setName] = useState("");
  const [type, setType] = useState<"income" | "expense">("expense");
  const [color, setColor] = useState(COLORS[0]);

  const filtered = categories.filter((c) => c.type === filterType);

  const add = async () => {
    if (!name) return;
    const ok = await handle(
      supabase.from("categories").insert({ budget_id: budgetId, name, type, color, icon: "circle" }),
      { onSuccess: onChanged },
    );
    if (ok) {
      setName("");
      setShowAdd(false);
    }
  };

  const remove = (id: string) =>
    handle(supabase.from("categories").delete().eq("id", id), { onSuccess: onChanged });

  return (
    <>
      <p className="text-sm font-semibold text-foreground">{t("budget.categories")}</p>
      <div className="flex bg-card rounded-xl p-1">
        {(["expense", "income"] as const).map((tp) => (
          <button
            key={tp}
            onClick={() => setFilterType(tp)}
            className={`flex-1 py-2 rounded-lg text-sm font-medium transition-colors ${
              filterType === tp ? "bg-primary text-primary-foreground" : "text-muted-foreground"
            }`}
          >
            {tp === "expense" ? t("transaction.expense") : t("transaction.income")}
          </button>
        ))}
      </div>

      <div className="space-y-2">
        {filtered.map((cat) => (
          <div key={cat.id} className="bg-card rounded-xl p-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-4 h-4 rounded-full" style={{ backgroundColor: cat.color }} />
              <span className="text-sm font-medium text-foreground">{cat.name}</span>
            </div>
            <button onClick={() => remove(cat.id)} className="text-muted-foreground hover:text-destructive">
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>

      {showAdd ? (
        <div className="bg-card rounded-2xl p-5 space-y-3">
          <Input
            placeholder={t("budget.categoryName")}
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="bg-secondary border-border h-12"
          />
          <div className="flex gap-2">
            {(["expense", "income"] as const).map((tp) => (
              <button
                key={tp}
                onClick={() => setType(tp)}
                className={`flex-1 py-2 rounded-lg text-sm border transition-colors ${
                  type === tp
                    ? "border-primary bg-primary/10 text-foreground"
                    : "border-border text-muted-foreground"
                }`}
              >
                {tp === "expense" ? t("transaction.expense") : t("transaction.income")}
              </button>
            ))}
          </div>
          <ColorSwatch colors={COLORS} value={color} onChange={setColor} size="sm" />
          <div className="flex gap-2">
            <Button onClick={add} className="flex-1 h-10">
              {t("common.add")}
            </Button>
            <Button variant="outline" onClick={() => setShowAdd(false)} className="h-10">
              {t("common.cancel")}
            </Button>
          </div>
        </div>
      ) : (
        <Button variant="outline" onClick={() => setShowAdd(true)} className="w-full h-12">
          <Plus className="w-4 h-4 mr-2" /> {t("budget.addCategory")}
        </Button>
      )}
    </>
  );
};

export default CategoriesSection;
