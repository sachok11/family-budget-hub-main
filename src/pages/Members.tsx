import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useProfile } from "@/contexts/ProfileContext";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { useTranslation } from "react-i18next";
import { handle } from "@/lib/handle";
import { useFamilyMembers } from "@/features/members/useFamilyMembers";
import AddMemberForm from "@/features/members/AddMemberForm";
import MemberCard from "@/features/members/MemberCard";
import BackHeader from "@/components/shared/BackHeader";
import LanguageSwitcher from "@/components/shared/LanguageSwitcher";

const Members = () => {
  const { familyId: ctxFamilyId, setFamilyId } = useProfile();
  const { signOut, user } = useAuth();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [familyId, setLocalFamilyId] = useState<string | null>(ctxFamilyId);
  const [isOwner, setIsOwner] = useState(false);
  const { members, refresh } = useFamilyMembers(familyId);

  useEffect(() => {
    if (!user) return;
    (async () => {
      let fid = ctxFamilyId;
      if (!fid) {
        const { data: families } = await supabase.from("families").select("*").limit(1);
        if (families?.length) {
          fid = families[0].id;
          setFamilyId(fid);
        }
      }
      if (!fid) return;
      setLocalFamilyId(fid);
      const { data: family } = await supabase
        .from("families")
        .select("owner_id")
        .eq("id", fid)
        .maybeSingle();
      setIsOwner(family?.owner_id === user.id);
    })();
  }, [user, ctxFamilyId]);

  const remove = (id: string) => {
    if (!confirm(t("members.removeConfirm"))) return;
    handle(supabase.from("family_members").delete().eq("id", id), { onSuccess: refresh });
  };

  const rename = (id: string, name: string) =>
    handle(supabase.from("family_members").update({ display_name: name }).eq("id", id), { onSuccess: refresh });

  const handleSignOut = async () => {
    await signOut();
    navigate("/auth");
  };

  return (
    <div className="px-4 pt-6 space-y-6 max-w-md mx-auto pb-8">
      <BackHeader title={t("members.title")} to="/profiles" action={<LanguageSwitcher />} />

      <div className="space-y-2">
        {members.map((m) => (
          <MemberCard
            key={m.id}
            member={m}
            canDelete={isOwner && m.role !== "owner"}
            onDelete={remove}
            onRename={rename}
          />
        ))}
      </div>

      {isOwner && familyId && members.length < 5 && (
        <AddMemberForm familyId={familyId} onAdded={refresh} />
      )}

      <Button variant="outline" onClick={handleSignOut} className="w-full h-12 text-destructive border-destructive/30">
        {t("auth.signOut")}
      </Button>
    </div>
  );
};

export default Members;
