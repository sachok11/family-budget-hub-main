import { useTranslation } from "react-i18next";
import { formatMoney } from "@/lib/money";

interface Props {
  income: number;
  expenses: number;
  currency: string;
}

const ReportSummaryCards = ({ income, expenses, currency }: Props) => {
  const { t } = useTranslation();
  const balance = income - expenses;
  return (
    <div className="grid grid-cols-3 gap-2">
      <div className="bg-card rounded-xl p-3 text-center">
        <p className="text-[10px] text-muted-foreground uppercase">{t("reports.income")}</p>
        <p className="text-sm font-bold text-budget-green">{formatMoney(income, currency)}</p>
      </div>
      <div className="bg-card rounded-xl p-3 text-center">
        <p className="text-[10px] text-muted-foreground uppercase">{t("reports.expenses")}</p>
        <p className="text-sm font-bold text-budget-red">{formatMoney(expenses, currency)}</p>
      </div>
      <div className="bg-card rounded-xl p-3 text-center">
        <p className="text-[10px] text-muted-foreground uppercase">{t("savings.remaining")}</p>
        <p className={`text-sm font-bold ${balance >= 0 ? "text-budget-green" : "text-budget-red"}`}>
          {formatMoney(balance, currency)}
        </p>
      </div>
    </div>
  );
};

export default ReportSummaryCards;
