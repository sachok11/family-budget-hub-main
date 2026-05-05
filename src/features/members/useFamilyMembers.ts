import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Tables } from "@/integrations/supabase/types";

export const useFamilyMembers = (familyId: string | null) => {
  const [members, setMembers] = useState<Tables<"family_members">[]>([]);
  const [loading, setLoading] = useState(false);

  const refresh = async () => {
    if (!familyId) {
      setMembers([]);
      return;
    }
    setLoading(true);
    const { data } = await supabase
      .from("family_members")
      .select("*")
      .eq("family_id", familyId)
      .order("created_at");
    setMembers(data || []);
    setLoading(false);
  };

  useEffect(() => {
    refresh();
  }, [familyId]);

  return { members, loading, refresh };
};
