import { useCallback, useEffect, useMemo, useState } from "react";
import { monthStartISO, monthEndISO, toISO, parseISO } from "@/lib/dates";

export type RangePreset = "thisMonth" | "lastMonth" | "last30" | "last90" | "ytd" | "all" | "custom";

export interface DateRange {
  start: string; // inclusive
  end: string;   // inclusive
  preset: RangePreset;
  label?: string;
}

const STORAGE_KEY = "fb.dateRange";
const ALL_TIME_START = "1970-01-01";

const computeRange = (preset: RangePreset, custom?: { start: string; end: string }): DateRange => {
  const now = new Date();
  switch (preset) {
    case "thisMonth":
      return { start: monthStartISO(now), end: monthEndISO(now), preset };
    case "lastMonth": {
      const d = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      return { start: monthStartISO(d), end: monthEndISO(d), preset };
    }
    case "last30": {
      const start = new Date(now);
      start.setDate(now.getDate() - 29);
      return { start: toISO(start), end: toISO(now), preset };
    }
    case "last90": {
      const start = new Date(now);
      start.setDate(now.getDate() - 89);
      return { start: toISO(start), end: toISO(now), preset };
    }
    case "ytd":
      return { start: `${now.getFullYear()}-01-01`, end: toISO(now), preset };
    case "all":
      return { start: ALL_TIME_START, end: toISO(now), preset };
    case "custom":
      return {
        start: custom?.start || monthStartISO(now),
        end: custom?.end || monthEndISO(now),
        preset,
      };
  }
};

export const useDateRange = (defaultPreset: RangePreset = "thisMonth") => {
  const [range, setRangeState] = useState<DateRange>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as DateRange;
        if (parsed.preset === "custom") return parsed;
        return computeRange(parsed.preset);
      }
    } catch {}
    return computeRange(defaultPreset);
  });

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(range));
  }, [range]);

  const setPreset = useCallback((preset: RangePreset) => {
    setRangeState(computeRange(preset));
  }, []);

  const setCustom = useCallback((start: string, end: string) => {
    const a = start <= end ? start : end;
    const b = start <= end ? end : start;
    setRangeState({ start: a, end: b, preset: "custom" });
  }, []);

  const isCurrentMonth = useMemo(() => {
    const now = new Date();
    return range.start === monthStartISO(now) && range.end === monthEndISO(now);
  }, [range]);

  return { range, setPreset, setCustom, isCurrentMonth };
};

export const ALL_TIME_START_ISO = ALL_TIME_START;
