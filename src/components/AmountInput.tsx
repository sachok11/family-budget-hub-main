import * as React from "react";
import { cn } from "@/lib/utils";

interface AmountInputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "value" | "onChange" | "type"> {
  value: string;
  onValueChange: (val: string) => void;
}

/**
 * Sanitized numeric input — strips minus signs and any non-digit/dot chars,
 * allows only one decimal point. Uses inputMode="decimal" so mobile keyboards
 * don't show the minus key.
 */
export const AmountInput = React.forwardRef<HTMLInputElement, AmountInputProps>(
  ({ value, onValueChange, className, placeholder = "0.00", ...rest }, ref) => {
    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const cleaned = e.target.value.replace(/[^0-9.]/g, "");
      const parts = cleaned.split(".");
      const safe = parts[0] + (parts.length > 1 ? "." + parts.slice(1).join("").slice(0, 2) : "");
      onValueChange(safe);
    };
    return (
      <input
        ref={ref}
        type="text"
        inputMode="decimal"
        value={value}
        onChange={handleChange}
        placeholder={placeholder}
        className={cn(
          "flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-base ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 md:text-sm",
          className,
        )}
        {...rest}
      />
    );
  },
);
AmountInput.displayName = "AmountInput";
