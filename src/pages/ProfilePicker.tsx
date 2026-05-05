import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useProfile } from "@/contexts/ProfileContext";
import { Tables } from "@/integrations/supabase/types";
import { useTranslation } from "react-i18next";
import LanguageSwitcher from "@/components/shared/LanguageSwitcher";

type FamilyMember = Tables<"family_members">;

const ProfilePicker = () => {
  const { user } = useAuth();
  const { setActiveProfile, setFamilyId, setBudgetId } = useProfile();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [members, setMembers] = useState<FamilyMember[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    const load = async () => {
      const { data: families } = await supabase.from("families").select("*").limit(1);
      if (!families?.length) return;
      const family = families[0];
      setFamilyId(family.id);

      const { data: budgets } = await supabase.from("budgets").select("*").eq("family_id", family.id).limit(1);
      if (budgets?.length) setBudgetId(budgets[0].id);

      const { data: membersData } = await supabase.from("family_members").select("*").eq("family_id", family.id);
      setMembers(membersData || []);
      setLoading(false);
    };
    load();
  }, [user]);

  const getInitials = (name: string) => {
    return name.split(" ").map(w => w[0]).join("").toUpperCase().slice(0, 2);
  };

  const handleSelectProfile = (member: FamilyMember) => {
    if (member.pin_hash) {
      navigate(`/pin/${member.id}`);
    } else {
      setActiveProfile(member);
      navigate("/dashboard");
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center px-6 relative">
      <div className="absolute top-4 right-4">
        <LanguageSwitcher />
      </div>
      <h1 className="text-2xl font-semibold text-foreground mb-10">{t("profilePicker.title")}</h1>

      <div className="grid grid-cols-2 gap-6 max-w-xs w-full mb-10">
        {members.map((member) => (
          <button
            key={member.id}
            onClick={() => handleSelectProfile(member)}
            className="flex flex-col items-center gap-3 group"
          >
            <div
              className="w-24 h-24 rounded-full flex items-center justify-center text-2xl font-bold text-white transition-transform group-hover:scale-110 group-active:scale-95"
              style={{ backgroundColor: member.avatar_color }}
            >
              {getInitials(member.display_name)}
            </div>
            <span className="text-sm text-muted-foreground group-hover:text-foreground transition-colors">
              {member.display_name}
            </span>
            {member.pin_hash && (
              <svg className="w-4 h-4 text-muted-foreground" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
              </svg>
            )}
          </button>
        ))}
      </div>

      <button
        onClick={() => navigate("/members")}
        className="text-sm text-muted-foreground hover:text-foreground border border-border rounded-lg px-6 py-2 transition-colors"
      >
        {t("profilePicker.manageProfiles")}
      </button>
    </div>
  );
};

export default ProfilePicker;
