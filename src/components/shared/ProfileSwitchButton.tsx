import { Users } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useProfile } from "@/contexts/ProfileContext";
import ProfileAvatar from "./ProfileAvatar";

const ProfileSwitchButton = () => {
  const { activeProfile, setActiveProfile } = useProfile();
  const navigate = useNavigate();
  return (
    <button
      onClick={() => {
        setActiveProfile(null);
        navigate("/profiles");
      }}
      className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
    >
      {activeProfile ? (
        <ProfileAvatar name={activeProfile.display_name} color={activeProfile.avatar_color} size="sm" />
      ) : (
        <Users className="w-5 h-5" />
      )}
      <span>Switch</span>
    </button>
  );
};

export default ProfileSwitchButton;
