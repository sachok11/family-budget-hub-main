import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useProfile } from "@/contexts/ProfileContext";
import { useCategories } from "@/features/categories/useCategories";
import { useFamilyMembers } from "@/features/members/useFamilyMembers";
import { useRangeTransactions } from "@/features/transactions/useRangeTransactions";
import { useDateRange } from "@/hooks/useDateRange";
import { eachDayISO, formatShortDate, diffDays } from "@/lib/dates";
import BudgetSwitcher from "@/features/budget/BudgetSwitcher";
import DateRangePicker from "@/components/shared/DateRangePicker";
import ReportSummaryCards from "@/features/reports/ReportSummaryCards";
import { CategoryPieChart, DailySpendingChart } from "@/features/reports/ReportCharts";
import MemberSpendingList from "@/features/reports/MemberSpendingList";

const Reports = () => {
  const { budgetId, familyId, currency } = useProfile();
  const { t, i18n } = useTranslation();
  const { range, setPreset, setCustom } = useDateRange("thisMonth");
  const { categories } = useCategories(budgetId);
  const { members } = useFamilyMembers(familyId);
  const { transactions } = useRangeTransactions(budgetId, range.start, range.end);

  const catType = (id: string) => categories.find((c) => c.id === id)?.type;

  const totalIncome = transactions
    .filter((t) => catType(t.category_id) === "income")
    .reduce((s, t) => s + Number(t.amount), 0);
  const totalExpenses = transactions
    .filter((t) => catType(t.category_id) === "expense")
    .reduce((s, t) => s + Number(t.amount), 0);

  const pieData = categories
    .filter((c) => c.type === "expense")
    .map((c) => ({
      name: c.name,
      value: transactions.filter((t) => t.category_id === c.id).reduce((s, t) => s + Number(t.amount), 0),
      color: c.color,
    }))
    .filter((d) => d.value > 0);

  // Build histogram across the selected range (zero-filled).
  // For ranges > 90 days, bucket weekly to keep the chart readable.
  const barData = useMemo(() => {
    const days = diffDays(range.start, range.end);
    const expenseTxns = transactions.filter((t) => catType(t.category_id) === "expense");
    if (days <= 0) return [];

    if (days > 90) {
      // weekly buckets
      const buckets: Record<string, number> = {};
      const weekKey = (iso: string) => {
        // anchor each date to its week start (Mon)
        const [y, m, d] = iso.split("-").map(Number);
        const date = new Date(y, m - 1, d);
        const dow = (date.getDay() + 6) % 7; // 0=Mon
        date.setDate(date.getDate() - dow);
        return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
      };
      // seed empty weeks across the range
      const allDays = eachDayISO(range.start, range.end);
      allDays.forEach((iso) => {
        const k = weekKey(iso);
        if (!(k in buckets)) buckets[k] = 0;
      });
      expenseTxns.forEach((t) => {
        const k = weekKey(t.date);
        if (k in buckets) buckets[k] += Number(t.amount);
      });
      return Object.entries(buckets)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([k, v]) => ({ day: formatShortDate(k, i18n.language), amount: v }));
    }

    // daily buckets
    const dayList = eachDayISO(range.start, range.end);
    const byDay: Record<string, number> = Object.fromEntries(dayList.map((d) => [d, 0]));
    expenseTxns.forEach((t) => {
      if (t.date in byDay) byDay[t.date] += Number(t.amount);
    });
    return dayList.map((iso) => ({
      day: days > 31 ? formatShortDate(iso, i18n.language) : String(Number(iso.slice(-2))),
      amount: byDay[iso],
    }));
  }, [transactions, range.start, range.end, categories, i18n.language]);

  const memberData = members
    .map((m) => ({
      name: m.display_name,
      color: m.avatar_color,
      spent: transactions
        .filter((t) => t.member_id === m.id && catType(t.category_id) === "expense")
        .reduce((s, t) => s + Number(t.amount), 0),
    }))
    .filter((m) => m.spent > 0);

  const headingLabel =
    range.preset === "thisMonth"
      ? new Date().toLocaleDateString(i18n.language, { month: "long", year: "numeric" })
      : range.preset === "custom"
      ? `${formatShortDate(range.start, i18n.language)} – ${formatShortDate(range.end, i18n.language)}`
      : t(`range.${range.preset}` as any);

  return (
    <div className="px-4 pt-6 space-y-5 pb-4">
      <h1 className="text-xl font-bold text-foreground">
        {t("reports.rangeTitle")} · {headingLabel}
      </h1>
      <div className="flex items-center justify-between gap-2">
        <BudgetSwitcher />
        <DateRangePicker range={range} onPreset={setPreset} onCustom={setCustom} />
      </div>
      <ReportSummaryCards income={totalIncome} expenses={totalExpenses} currency={currency} />
      {pieData.length > 0 && <CategoryPieChart data={pieData} currency={currency} />}
      {barData.some((d) => d.amount > 0) && <DailySpendingChart data={barData} currency={currency} />}
      {memberData.length > 0 && <MemberSpendingList data={memberData} currency={currency} />}
      {transactions.length === 0 && (
        <p className="text-center text-muted-foreground text-sm py-8">{t("reports.noTransactions")}</p>
      )}
    </div>
  );
};

export default Reports;
