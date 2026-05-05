import { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useProfile } from "@/contexts/ProfileContext";
import bcrypt from "bcryptjs";
import { toast } from "@/hooks/use-toast";
import { Tables } from "@/integrations/supabase/types";
import { useTranslation } from "react-i18next";

type FamilyMember = Tables<"family_members">;

const PinEntry = () => {
  const { memberId } = useParams();
  const navigate = useNavigate();
  const { setActiveProfile } = useProfile();
  const { t } = useTranslation();
  const [pin, setPin] = useState("");
  const [member, setMember] = useState<FamilyMember | null>(null);

  useEffect(() => {
    if (!memberId) return;
    supabase.from("family_members").select("*").eq("id", memberId).single()
      .then(({ data }) => setMember(data));
  }, [memberId]);

  const handleDigit = (digit: string) => {
    if (pin.length >= 4) return;
    const newPin = pin + digit;
    setPin(newPin);

    if (newPin.length === 4) {
      setTimeout(async () => {
        if (!member?.pin_hash) return;
        const match = await bcrypt.compare(newPin, member.pin_hash);
        if (match) {
          setActiveProfile(member);
          navigate("/dashboard");
        } else {
          toast({ title: t("pin.wrongPin"), description: t("pin.tryAgain"), variant: "destructive" });
          setPin("");
        }
      }, 100);
    }
  };

  const handleDelete = () => setPin(pin.slice(0, -1));

  const getInitials = (name: string) => name.split(" ").map(w => w[0]).join("").toUpperCase().slice(0, 2);

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center px-6">
      {member && (
        <>
          <div
            className="w-20 h-20 rounded-full flex items-center justify-center text-xl font-bold text-white mb-4"
            style={{ backgroundColor: member.avatar_color }}
          >
            {getInitials(member.display_name)}
          </div>
          <p className="text-foreground font-medium mb-2">{member.display_name}</p>
        </>
      )}

      <p className="text-muted-foreground text-sm mb-8">{t("pin.enterPin")}</p>

      <div className="flex gap-4 mb-10">
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className={`w-4 h-4 rounded-full transition-colors ${
              i < pin.length ? "bg-primary" : "bg-border"
            }`}
          />
        ))}
      </div>

      <div className="grid grid-cols-3 gap-4 max-w-[240px]">
        {["1","2","3","4","5","6","7","8","9","","0","←"].map((key) => (
          <button
            key={key}
            onClick={() => key === "←" ? handleDelete() : key && handleDigit(key)}
            className={`w-16 h-16 rounded-full flex items-center justify-center text-xl font-medium transition-colors ${
              key ? "bg-card text-foreground hover:bg-secondary active:bg-border" : "invisible"
            }`}
          >
            {key}
          </button>
        ))}
      </div>

      <button onClick={() => navigate("/profiles")} className="mt-8 text-sm text-muted-foreground hover:text-foreground">
        {t("pin.back")}
      </button>
    </div>
  );
};

export default PinEntry;
