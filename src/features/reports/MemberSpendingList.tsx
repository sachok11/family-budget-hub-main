import { useTranslation } from "react-i18next";
import { formatMoney } from "@/lib/money";
import ProfileAvatar from "@/components/shared/ProfileAvatar";

interface Item {
  name: string;
  color: string;
  spent: number;
}

const MemberSpendingList = ({ data, currency }: { data: Item[]; currency: string }) => {
  const { t } = useTranslation();
  return (
    <div className="bg-card rounded-2xl p-5">
      <p className="text-sm font-semibold text-foreground mb-4">{t("reports.byMember")}</p>
      <div className="space-y-3">
        {data.map((m, i) => (
          <div key={i} className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <ProfileAvatar name={m.name} color={m.color} size="sm" />
              <span className="text-sm text-foreground">{m.name}</span>
            </div>
            <span className="text-sm font-semibold text-foreground">{formatMoney(m.spent, currency)}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

export default MemberSpendingList;
