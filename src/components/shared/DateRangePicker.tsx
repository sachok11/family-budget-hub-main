import { useState } from "react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { CalendarRange } from "lucide-react";
import { useTranslation } from "react-i18next";
import { DateRange, RangePreset } from "@/hooks/useDateRange";
import { formatShortDate } from "@/lib/dates";
import { useTranslation as useI18n } from "react-i18next";

interface Props {
  range: DateRange;
  onPreset: (preset: RangePreset) => void;
  onCustom: (start: string, end: string) => void;
}

const PRESETS: RangePreset[] = ["thisMonth", "lastMonth", "last30", "last90", "ytd", "all"];

const DateRangePicker = ({ range, onPreset, onCustom }: Props) => {
  const { t, i18n } = useTranslation();
  const [open, setOpen] = useState(false);
  const [customStart, setCustomStart] = useState(range.start);
  const [customEnd, setCustomEnd] = useState(range.end);

  const label =
    range.preset === "all"
      ? t("range.all")
      : range.preset === "custom"
      ? `${formatShortDate(range.start, i18n.language)} – ${formatShortDate(range.end, i18n.language)}`
      : t(`range.${range.preset}`);

  const applyCustom = () => {
    onCustom(customStart, customEnd);
    setOpen(false);
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button className="flex items-center gap-2 bg-card rounded-full px-3 py-1.5 text-xs text-foreground border border-border hover:border-primary transition-colors">
          <CalendarRange className="w-3.5 h-3.5" />
          {label}
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-72 bg-card border-border p-3 space-y-3">
        <div className="grid grid-cols-2 gap-1.5">
          {PRESETS.map((p) => (
            <button
              key={p}
              onClick={() => {
                onPreset(p);
                setOpen(false);
              }}
              className={`text-xs px-2 py-1.5 rounded-md border transition-colors text-left ${
                range.preset === p
                  ? "border-primary bg-primary/10 text-foreground"
                  : "border-border text-muted-foreground hover:text-foreground"
              }`}
            >
              {t(`range.${p}`)}
            </button>
          ))}
        </div>
        <div className="border-t border-border pt-3 space-y-2">
          <p className="text-xs text-muted-foreground">{t("range.custom")}</p>
          <div className="flex gap-2">
            <Input
              type="date"
              value={customStart}
              onChange={(e) => setCustomStart(e.target.value)}
              className="bg-secondary border-border h-9 text-xs"
            />
            <Input
              type="date"
              value={customEnd}
              onChange={(e) => setCustomEnd(e.target.value)}
              className="bg-secondary border-border h-9 text-xs"
            />
          </div>
          <Button onClick={applyCustom} size="sm" className="w-full h-8">
            {t("common.confirm")}
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
};

export default DateRangePicker;
