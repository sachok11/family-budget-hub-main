import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Plus } from "lucide-react";
import bcrypt from "bcryptjs";
import { useTranslation } from "react-i18next";
import { handle } from "@/lib/handle";
import { supabase } from "@/integrations/supabase/client";
import ColorSwatch from "@/components/shared/ColorSwatch";

const AVATAR_COLORS = ["#3B82F6", "#8B5CF6", "#F97316", "#EC4899", "#14B8A6"];

interface Props {
  familyId: string;
  onAdded: () => void;
}

const AddMemberForm = ({ familyId, onAdded }: Props) => {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [color, setColor] = useState(AVATAR_COLORS[0]);
  const [pin, setPin] = useState("");

  const submit = async () => {
    if (!name) return;
    const pin_hash = pin.length === 4 ? await bcrypt.hash(pin, 10) : null;
    const ok = await handle(
      supabase.from("family_members").insert({
        family_id: familyId,
        display_name: name,
        avatar_color: color,
        pin_hash,
        role: "member" as const,
      }),
      { onSuccess: onAdded },
    );
    if (ok) {
      setName("");
      setPin("");
      setOpen(false);
    }
  };

  if (!open) {
    return (
      <Button variant="outline" onClick={() => setOpen(true)} className="w-full h-12">
        <Plus className="w-4 h-4 mr-2" /> {t("members.addMember")}
      </Button>
    );
  }

  return (
    <div className="bg-card rounded-2xl p-5 space-y-3">
      <Input
        placeholder={t("members.memberName")}
        value={name}
        onChange={(e) => setName(e.target.value)}
        className="bg-secondary border-border h-12"
      />
      <div>
        <p className="text-xs text-muted-foreground mb-2">{t("budget.color")}</p>
        <ColorSwatch colors={AVATAR_COLORS} value={color} onChange={setColor} />
      </div>
      <Input
        placeholder="PIN (1234)"
        value={pin}
        onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 4))}
        inputMode="numeric"
        maxLength={4}
        className="bg-secondary border-border h-12"
      />
      <div className="flex gap-2">
        <Button onClick={submit} className="flex-1 h-10">
          {t("common.add")}
        </Button>
        <Button variant="outline" onClick={() => setOpen(false)} className="h-10">
          {t("common.cancel")}
        </Button>
      </div>
    </div>
  );
};

export default AddMemberForm;
