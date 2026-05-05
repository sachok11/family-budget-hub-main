import { getInitials } from "@/lib/initials";
import { cn } from "@/lib/utils";

interface Props {
  name: string;
  color: string;
  size?: "sm" | "md" | "lg" | "xl";
  className?: string;
}

const sizeMap = {
  sm: "w-8 h-8 text-xs",
  md: "w-10 h-10 text-sm",
  lg: "w-12 h-12 text-sm",
  xl: "w-24 h-24 text-2xl",
};

const ProfileAvatar = ({ name, color, size = "md", className }: Props) => (
  <div
    className={cn(
      "rounded-full flex items-center justify-center font-bold text-white shrink-0",
      sizeMap[size],
      className,
    )}
    style={{ backgroundColor: color }}
  >
    {getInitials(name)}
  </div>
);

export default ProfileAvatar;
