import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";

interface Currency {
  code: string;
  symbol: string;
  name: string;
  flag: string;
}

interface CurrencyPickerProps {
  value: string;
  onChange: (code: string) => void;
  trigger: React.ReactNode;
}

const RECENT_KEY = "recent_currencies";

const CurrencyPicker: React.FC<CurrencyPickerProps> = ({ value, onChange, trigger }) => {
  const [open, setOpen] = useState(false);
  const [currencies, setCurrencies] = useState<Currency[]>([]);
  const [recents, setRecents] = useState<string[]>([]);

  useEffect(() => {
    supabase.from("currencies").select("*").then(({ data }) => setCurrencies((data as Currency[]) || []));
    try {
      const r = JSON.parse(localStorage.getItem(RECENT_KEY) || "[]");
      setRecents(Array.isArray(r) ? r : []);
    } catch {}
  }, []);

  const select = (code: string) => {
    onChange(code);
    const next = [code, ...recents.filter((c) => c !== code)].slice(0, 3);
    setRecents(next);
    localStorage.setItem(RECENT_KEY, JSON.stringify(next));
    setOpen(false);
  };

  const uah = currencies.find((c) => c.code === "UAH");
  const recentList = recents.map((code) => currencies.find((c) => c.code === code)).filter(Boolean) as Currency[];
  const rest = currencies.filter((c) => c.code !== "UAH" && !recents.includes(c.code));

  const Row = ({ c, featured }: { c: Currency; featured?: boolean }) => (
    <button
      onClick={() => select(c.code)}
      className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-left transition-colors ${
        value === c.code ? "bg-primary/10" : "hover:bg-secondary"
      } ${featured ? "border border-primary/40" : ""}`}
    >
      <span className="text-2xl">{c.flag}</span>
      <div className="flex-1">
        <p className="text-sm font-medium text-foreground">
          {c.code} <span className="text-muted-foreground">{c.symbol}</span>
        </p>
        <p className="text-xs text-muted-foreground">{c.name}</p>
      </div>
      {featured && <span className="text-[10px] text-primary uppercase">Featured</span>}
    </button>
  );

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>{trigger}</SheetTrigger>
      <SheetContent side="bottom" className="bg-card max-h-[80vh] overflow-y-auto">
        <SheetHeader>
          <SheetTitle>Select Currency</SheetTitle>
        </SheetHeader>
        <div className="space-y-1 mt-4">
          {uah && <Row c={uah} featured />}
          {recentList.length > 0 && (
            <>
              <p className="text-[10px] uppercase text-muted-foreground px-4 pt-3">Recently used</p>
              {recentList.map((c) => <Row key={c.code} c={c} />)}
            </>
          )}
          <p className="text-[10px] uppercase text-muted-foreground px-4 pt-3">All currencies</p>
          {rest.map((c) => <Row key={c.code} c={c} />)}
        </div>
      </SheetContent>
    </Sheet>
  );
};

export default CurrencyPicker;
