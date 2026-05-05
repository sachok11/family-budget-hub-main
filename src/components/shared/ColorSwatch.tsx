import { cn } from "@/lib/utils";

interface Props {
  colors: readonly string[];
  value: string;
  onChange: (color: string) => void;
  size?: "sm" | "md";
}

const ColorSwatch = ({ colors, value, onChange, size = "md" }: Props) => {
  const cls = size === "sm" ? "w-8 h-8" : "w-10 h-10";
  return (
    <div className="flex gap-2 flex-wrap">
      {colors.map((c) => (
        <button
          key={c}
          type="button"
          onClick={() => onChange(c)}
          className={cn(
            cls,
            "rounded-full border-2 transition-transform",
            value === c ? "border-foreground scale-110" : "border-transparent",
          )}
          style={{ backgroundColor: c }}
        />
      ))}
    </div>
  );
};

export default ColorSwatch;
