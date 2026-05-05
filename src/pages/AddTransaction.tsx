import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useProfile } from "@/contexts/ProfileContext";
import { Tables } from "@/integrations/supabase/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AmountInput } from "@/components/AmountInput";
import { Trash2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { handle } from "@/lib/handle";
import { currencySymbol } from "@/lib/money";
import { todayISO } from "@/lib/dates";
import BudgetSwitcher from "@/features/budget/BudgetSwitcher";
import BackHeader from "@/components/shared/BackHeader";

type Category = Tables<"categories">;

const AddTransaction = () => {
  const { activeProfile, budgetId, currency } = useProfile();
  const navigate = useNavigate();
  const { id: editId } = useParams<{ id: string }>();
  const { t } = useTranslation();
  const isEdit = Boolean(editId);

  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [date, setDate] = useState(todayISO());
  const [categoryId, setCategoryId] = useState("");
  const [categories, setCategories] = useState<Category[]>([]);
  const [saving, setSaving] = useState(false);
  const [loadedBudgetId, setLoadedBudgetId] = useState<string | null>(null);

  useEffect(() => {
    if (!isEdit) return;
    supabase
      .from("transactions")
      .select("*")
      .eq("id", editId!)
      .maybeSingle()
      .then(({ data }) => {
        if (!data) return;
        setAmount(String(data.amount));
        setDescription(data.description || "");
        setDate(data.date);
        setCategoryId(data.category_id);
        setLoadedBudgetId(data.budget_id);
      });
  }, [editId, isEdit]);

  const activeBudgetId = isEdit ? loadedBudgetId : budgetId;

  useEffect(() => {
    if (!activeBudgetId) return;
    supabase
      .from("categories")
      .select("*")
      .eq("budget_id", activeBudgetId)
      .then(({ data }) => {
        setCategories(data || []);
        if (!isEdit && data?.length && !categoryId) setCategoryId(data[0].id);
      });
  }, [activeBudgetId, isEdit]);

  const selectedCat = categories.find((c) => c.id === categoryId);
  const isIncome = selectedCat?.type === "income";

  const save = async () => {
    if (!amount || !categoryId || !activeBudgetId || !activeProfile) return;
    setSaving(true);
    const payload = {
      category_id: categoryId,
      amount: parseFloat(amount),
      description: description || null,
      date,
    };
    const op = isEdit
      ? supabase.from("transactions").update(payload).eq("id", editId!)
      : supabase.from("transactions").insert({
          ...payload,
          budget_id: activeBudgetId,
          member_id: activeProfile.id,
        });
    const ok = await handle(op, { success: isEdit ? t("transaction.updated") : t("transaction.added") });
    setSaving(false);
    if (ok) navigate("/dashboard");
  };

  const remove = async () => {
    if (!editId || !confirm(t("transaction.deleteConfirm"))) return;
    const ok = await handle(supabase.from("transactions").delete().eq("id", editId), {
      success: t("transaction.deleted"),
    });
    if (ok) navigate("/dashboard");
  };

  const incomeCats = categories.filter((c) => c.type === "income");
  const expenseCats = categories.filter((c) => c.type === "expense");

  const renderCategoryPills = (list: Category[]) =>
    list.map((cat) => (
      <button
        key={cat.id}
        onClick={() => setCategoryId(cat.id)}
        className={`flex items-center gap-2 rounded-full px-4 py-2.5 shrink-0 border transition-colors ${
          categoryId === cat.id ? "border-primary bg-primary/10" : "border-border bg-card"
        }`}
      >
        <div className="w-3 h-3 rounded-full" style={{ backgroundColor: cat.color }} />
        <span className="text-sm text-foreground">{cat.name}</span>
      </button>
    ));

  return (
    <div className="px-4 pt-6 space-y-6">
      <BackHeader
        title={isEdit ? t("transaction.editTitle") : t("transaction.addTitle")}
        action={
          isEdit ? (
            <button onClick={remove} className="text-muted-foreground hover:text-destructive p-2">
              <Trash2 className="w-5 h-5" />
            </button>
          ) : undefined
        }
      />

      {!isEdit && <BudgetSwitcher />}

      {selectedCat && (
        <div
          className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold ${
            isIncome ? "bg-budget-green/10 text-budget-green" : "bg-budget-red/10 text-budget-red"
          }`}
        >
          <span className="text-base leading-none">{isIncome ? "+" : "−"}</span>
          {isIncome ? t("transaction.income") : t("transaction.expense")}
        </div>
      )}

      <div className="bg-card rounded-2xl p-8 text-center">
        <p className="text-muted-foreground text-xs uppercase tracking-wide mb-2">{t("transaction.amount")}</p>
        <div className="flex items-center justify-center gap-2">
          <span className={`text-3xl ${isIncome ? "text-budget-green" : "text-muted-foreground"}`}>
            {isIncome ? "+" : ""}{currencySymbol(currency)}
          </span>
          <AmountInput
            value={amount}
            onValueChange={setAmount}
            placeholder="0.00"
            className={`text-4xl font-bold bg-transparent border-0 text-center w-40 h-auto p-0 focus-visible:ring-0 ${
              isIncome ? "text-budget-green" : "text-foreground"
            }`}
          />
        </div>
      </div>

      <div className="space-y-3">
        {incomeCats.length > 0 && (
          <div>
            <p className="text-xs font-semibold text-budget-green uppercase tracking-wide mb-2">
              + {t("transaction.income")}
            </p>
            <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">{renderCategoryPills(incomeCats)}</div>
          </div>
        )}
        {expenseCats.length > 0 && (
          <div>
            <p className="text-xs font-semibold text-budget-red uppercase tracking-wide mb-2">
              − {t("transaction.expense")}
            </p>
            <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">{renderCategoryPills(expenseCats)}</div>
          </div>
        )}
      </div>

      <div>
        <p className="text-sm font-medium text-foreground mb-2">{t("transaction.description")}</p>
        <Input
          placeholder={t("transaction.descriptionPlaceholder")}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className="bg-card border-border h-12"
        />
      </div>

      <div>
        <p className="text-sm font-medium text-foreground mb-2">{t("transaction.date")}</p>
        <Input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className="bg-card border-border h-12"
        />
      </div>

      <Button onClick={save} className="w-full h-12 text-base font-semibold" disabled={saving || !amount || !categoryId}>
        {saving ? t("common.saving") : isEdit ? t("transaction.saveChanges") : t("transaction.saveTransaction")}
      </Button>
    </div>
  );
};

export default AddTransaction;
