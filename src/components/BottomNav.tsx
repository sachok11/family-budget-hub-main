import { useLocation, useNavigate } from "react-router-dom";
import { LayoutDashboard, PlusCircle, PiggyBank, BarChart3, Settings } from "lucide-react";
import { useTranslation } from "react-i18next";

const BottomNav = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { t } = useTranslation();

  const tabs = [
    { path: "/dashboard", icon: LayoutDashboard, label: t("nav.home") },
    { path: "/add", icon: PlusCircle, label: t("nav.add") },
    { path: "/savings", icon: PiggyBank, label: t("nav.savings") },
    { path: "/reports", icon: BarChart3, label: t("nav.reports") },
    { path: "/budget", icon: Settings, label: t("nav.budget") },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-card border-t border-border px-2 pb-safe">
      <div className="flex justify-around items-center h-16 max-w-md mx-auto">
        {tabs.map((tab) => {
          const active = location.pathname === tab.path;
          return (
            <button
              key={tab.path}
              onClick={() => navigate(tab.path)}
              className={`flex flex-col items-center gap-1 px-2 py-2 rounded-lg transition-colors ${
                active ? "text-primary" : "text-muted-foreground"
              }`}
            >
              <tab.icon className="w-5 h-5" />
              <span className="text-[10px] font-medium">{tab.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};

export default BottomNav;
