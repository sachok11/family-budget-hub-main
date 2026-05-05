import React, { createContext, useContext, useEffect, useState } from "react";
import { Tables } from "@/integrations/supabase/types";
import { supabase } from "@/integrations/supabase/client";

type FamilyMember = Tables<"family_members">;
type Budget = Tables<"budgets">;

interface ProfileContextType {
  activeProfile: FamilyMember | null;
  setActiveProfile: (profile: FamilyMember | null) => void;
  familyId: string | null;
  setFamilyId: (id: string | null) => void;
  budgetId: string | null;
  setBudgetId: (id: string | null) => void;
  isOwner: boolean;
  budgets: Budget[];
  currentBudget: Budget | null;
  refreshBudgets: () => Promise<void>;
  currency: string;
}

const ProfileContext = createContext<ProfileContextType | undefined>(undefined);

export const ProfileProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [activeProfile, setActiveProfile] = useState<FamilyMember | null>(null);
  const [familyId, setFamilyId] = useState<string | null>(null);
  const [budgetId, setBudgetId] = useState<string | null>(null);
  const [budgets, setBudgets] = useState<Budget[]>([]);

  const isOwner = activeProfile?.role === "owner";
  const currentBudget = budgets.find((b) => b.id === budgetId) || null;
  const currency = currentBudget?.currency || "USD";

  const refreshBudgets = async () => {
    if (!familyId) {
      setBudgets([]);
      return;
    }
    const { data } = await supabase.from("budgets").select("*").eq("family_id", familyId).order("created_at");
    setBudgets(data || []);
    if (data && data.length && !data.find((b) => b.id === budgetId)) {
      setBudgetId(data[0].id);
    }
  };

  useEffect(() => {
    refreshBudgets();
  }, [familyId]);

  return (
    <ProfileContext.Provider
      value={{
        activeProfile,
        setActiveProfile,
        familyId,
        setFamilyId,
        budgetId,
        setBudgetId,
        isOwner,
        budgets,
        currentBudget,
        refreshBudgets,
        currency,
      }}
    >
      {children}
    </ProfileContext.Provider>
  );
};

export const useProfile = () => {
  const context = useContext(ProfileContext);
  if (!context) throw new Error("useProfile must be used within ProfileProvider");
  return context;
};
