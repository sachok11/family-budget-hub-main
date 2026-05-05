import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Tooltip } from "recharts";
import { useTranslation } from "react-i18next";
import { formatMoney } from "@/lib/money";

interface PieDatum {
  name: string;
  value: number;
  color: string;
}

export const CategoryPieChart = ({ data, currency }: { data: PieDatum[]; currency: string }) => {
  const { t } = useTranslation();
  return (
    <div className="bg-card rounded-2xl p-5">
      <p className="text-sm font-semibold text-foreground mb-4">{t("reports.byCategory")}</p>
      <div className="flex items-center justify-center">
        <ResponsiveContainer width={200} height={200}>
          <PieChart>
            <Pie data={data} cx="50%" cy="50%" innerRadius={50} outerRadius={80} dataKey="value" paddingAngle={3}>
              {data.map((d, i) => (
                <Cell key={i} fill={d.color} />
              ))}
            </Pie>
            <Tooltip formatter={(v: number) => formatMoney(v, currency)} />
          </PieChart>
        </ResponsiveContainer>
      </div>
      <div className="flex flex-wrap gap-3 mt-4 justify-center">
        {data.map((d, i) => (
          <div key={i} className="flex items-center gap-1.5">
            <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: d.color }} />
            <span className="text-xs text-muted-foreground">{d.name}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

export const DailySpendingChart = ({
  data,
  currency,
}: {
  data: { day: string; amount: number }[];
  currency: string;
}) => {
  const { t } = useTranslation();
  return (
    <div className="bg-card rounded-2xl p-5">
      <p className="text-sm font-semibold text-foreground mb-4">{t("reports.dailySpending")}</p>
      <ResponsiveContainer width="100%" height={180}>
        <BarChart data={data}>
          <XAxis dataKey="day" tick={{ fontSize: 10, fill: "hsl(0 0% 60%)" }} axisLine={false} tickLine={false} />
          <YAxis tick={{ fontSize: 10, fill: "hsl(0 0% 60%)" }} axisLine={false} tickLine={false} width={35} />
          <Tooltip formatter={(v: number) => formatMoney(v, currency)} />
          <Bar dataKey="amount" fill="hsl(4 90% 58%)" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
};
