-- Currencies table
CREATE TABLE public.currencies (
  code text PRIMARY KEY,
  symbol text NOT NULL,
  name text NOT NULL,
  flag text NOT NULL DEFAULT ''
);

ALTER TABLE public.currencies ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone authenticated can view currencies"
  ON public.currencies FOR SELECT
  TO authenticated
  USING (true);

INSERT INTO public.currencies (code, symbol, name, flag) VALUES
  ('UAH', '₴',  'Ukrainian Hryvnia', '🇺🇦'),
  ('USD', '$',  'US Dollar',         '🇺🇸'),
  ('EUR', '€',  'Euro',              '🇪🇺'),
  ('GBP', '£',  'British Pound',     '🇬🇧'),
  ('PLN', 'zł', 'Polish Zloty',      '🇵🇱');

-- Recurring income
CREATE TABLE public.recurring_income (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  budget_id uuid NOT NULL,
  member_id uuid NOT NULL,
  name text NOT NULL,
  amount numeric NOT NULL,
  day_of_month integer NOT NULL CHECK (day_of_month BETWEEN 1 AND 31),
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.recurring_income ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Members can view recurring income"
  ON public.recurring_income FOR SELECT TO authenticated
  USING (budget_id IN (SELECT id FROM public.budgets WHERE family_id = public.get_family_id_for_user(auth.uid())));

CREATE POLICY "Members can insert recurring income"
  ON public.recurring_income FOR INSERT TO authenticated
  WITH CHECK (budget_id IN (SELECT id FROM public.budgets WHERE family_id = public.get_family_id_for_user(auth.uid())));

CREATE POLICY "Members can update recurring income"
  ON public.recurring_income FOR UPDATE TO authenticated
  USING (budget_id IN (SELECT id FROM public.budgets WHERE family_id = public.get_family_id_for_user(auth.uid())));

CREATE POLICY "Owners can delete recurring income"
  ON public.recurring_income FOR DELETE TO authenticated
  USING (budget_id IN (SELECT id FROM public.budgets WHERE family_id = public.get_family_id_for_user(auth.uid()) AND public.is_family_owner(auth.uid(), family_id)));

-- Savings goals
CREATE TABLE public.savings_goals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  budget_id uuid NOT NULL,
  name text NOT NULL,
  type text NOT NULL CHECK (type IN ('percentage','fixed')),
  value numeric NOT NULL,
  color text NOT NULL DEFAULT '#4CAF50',
  current_amount numeric NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.savings_goals ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Members can view savings goals"
  ON public.savings_goals FOR SELECT TO authenticated
  USING (budget_id IN (SELECT id FROM public.budgets WHERE family_id = public.get_family_id_for_user(auth.uid())));

CREATE POLICY "Members can insert savings goals"
  ON public.savings_goals FOR INSERT TO authenticated
  WITH CHECK (budget_id IN (SELECT id FROM public.budgets WHERE family_id = public.get_family_id_for_user(auth.uid())));

CREATE POLICY "Members can update savings goals"
  ON public.savings_goals FOR UPDATE TO authenticated
  USING (budget_id IN (SELECT id FROM public.budgets WHERE family_id = public.get_family_id_for_user(auth.uid())));

CREATE POLICY "Owners can delete savings goals"
  ON public.savings_goals FOR DELETE TO authenticated
  USING (budget_id IN (SELECT id FROM public.budgets WHERE family_id = public.get_family_id_for_user(auth.uid()) AND public.is_family_owner(auth.uid(), family_id)));

-- Enable scheduling extensions
CREATE EXTENSION IF NOT EXISTS pg_cron;
CREATE EXTENSION IF NOT EXISTS pg_net;