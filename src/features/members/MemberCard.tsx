import { useState } from "react";
import { Tables } from "@/integrations/supabase/types";
import { Trash2, Check, X, Pencil } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Input } from "@/components/ui/input";
import ProfileAvatar from "@/components/shared/ProfileAvatar";

type Member = Tables<"family_members">;

interface Props {
  member: Member;
  canDelete: boolean;
  onDelete: (id: string) => void;
  onRename?: (id: string, name: string) => void;
}

const MemberCard = ({ member, canDelete, onDelete, onRename }: Props) => {
  const { t } = useTranslation();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(member.display_name);

  const save = () => {
    if (name.trim() && name !== member.display_name) onRename?.(member.id, name.trim());
    setEditing(false);
  };

  return (
    <div className="bg-card rounded-xl p-4 flex items-center justify-between gap-2">
      <div className="flex items-center gap-3 min-w-0 flex-1">
        <ProfileAvatar name={member.display_name} color={member.avatar_color} size="lg" />
        <div className="min-w-0 flex-1">
          {editing ? (
            <Input
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && save()}
              className="h-8 bg-secondary border-border text-sm"
            />
          ) : (
            <p className="text-sm font-medium text-foreground truncate">{member.display_name}</p>
          )}
          <p className="text-xs text-muted-foreground capitalize">
            {member.role === "owner" ? t("members.owner") : t("members.member")}
            {member.pin_hash ? " · PIN" : ""}
          </p>
        </div>
      </div>
      <div className="flex items-center gap-1">
        {editing ? (
          <>
            <button onClick={save} className="text-budget-green hover:opacity-80 p-1.5"><Check className="w-4 h-4" /></button>
            <button onClick={() => { setEditing(false); setName(member.display_name); }} className="text-muted-foreground p-1.5"><X className="w-4 h-4" /></button>
          </>
        ) : (
          onRename && (
            <button onClick={() => setEditing(true)} className="text-muted-foreground hover:text-foreground p-1.5">
              <Pencil className="w-4 h-4" />
            </button>
          )
        )}
        {canDelete && !editing && (
          <button onClick={() => onDelete(member.id)} className="text-muted-foreground hover:text-destructive p-1.5">
            <Trash2 className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );
};

export default MemberCard;
