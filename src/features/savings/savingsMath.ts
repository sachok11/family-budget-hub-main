import { Tables } from "@/integrations/supabase/types";

type Goal = Tables<"savings_goals">;

export const targetForGoal = (g: Goal, monthlyIncome: number) =>
  g.type === "percentage" ? (Number(g.value) / 100) * monthlyIncome : Number(g.value);
