
-- Enable pgcrypto for PIN hashing
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Create app_role enum
CREATE TYPE public.app_role AS ENUM ('owner', 'member');

-- Create families table
CREATE TABLE public.families (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL DEFAULT 'My Family',
  owner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);
ALTER TABLE public.families ENABLE ROW LEVEL SECURITY;

-- Create family_members table
CREATE TABLE public.family_members (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  family_id UUID NOT NULL REFERENCES public.families(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  display_name TEXT NOT NULL,
  avatar_color TEXT NOT NULL DEFAULT '#3B82F6',
  pin_hash TEXT,
  role public.app_role NOT NULL DEFAULT 'member',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);
ALTER TABLE public.family_members ENABLE ROW LEVEL SECURITY;

-- Create budgets table
CREATE TABLE public.budgets (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  family_id UUID NOT NULL REFERENCES public.families(id) ON DELETE CASCADE,
  name TEXT NOT NULL DEFAULT 'Monthly Budget',
  monthly_limit NUMERIC NOT NULL DEFAULT 3000,
  currency TEXT NOT NULL DEFAULT 'USD',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);
ALTER TABLE public.budgets ENABLE ROW LEVEL SECURITY;

-- Create categories table
CREATE TABLE public.categories (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  budget_id UUID NOT NULL REFERENCES public.budgets(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('income', 'expense')) DEFAULT 'expense',
  color TEXT NOT NULL DEFAULT '#4CAF50',
  icon TEXT NOT NULL DEFAULT 'circle',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;

-- Create transactions table
CREATE TABLE public.transactions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  budget_id UUID NOT NULL REFERENCES public.budgets(id) ON DELETE CASCADE,
  member_id UUID NOT NULL REFERENCES public.family_members(id) ON DELETE CASCADE,
  category_id UUID NOT NULL REFERENCES public.categories(id) ON DELETE CASCADE,
  amount NUMERIC NOT NULL,
  description TEXT,
  date DATE NOT NULL DEFAULT CURRENT_DATE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;

-- Security definer function to get family_id for a user
CREATE OR REPLACE FUNCTION public.get_family_id_for_user(_user_id UUID)
RETURNS UUID
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT id FROM public.families WHERE owner_id = _user_id
  UNION
  SELECT family_id FROM public.family_members WHERE user_id = _user_id
  LIMIT 1
$$;

-- Security definer function to check if user is owner of a family
CREATE OR REPLACE FUNCTION public.is_family_owner(_user_id UUID, _family_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.families WHERE id = _family_id AND owner_id = _user_id
  )
$$;

-- RLS Policies for families
CREATE POLICY "Users can view their own family"
  ON public.families FOR SELECT
  TO authenticated
  USING (owner_id = auth.uid() OR id IN (SELECT family_id FROM public.family_members WHERE user_id = auth.uid()));

CREATE POLICY "Users can create a family"
  ON public.families FOR INSERT
  TO authenticated
  WITH CHECK (owner_id = auth.uid());

CREATE POLICY "Owners can update their family"
  ON public.families FOR UPDATE
  TO authenticated
  USING (owner_id = auth.uid());

-- RLS Policies for family_members
CREATE POLICY "Members can view family members"
  ON public.family_members FOR SELECT
  TO authenticated
  USING (family_id = public.get_family_id_for_user(auth.uid()));

CREATE POLICY "Owners can insert family members"
  ON public.family_members FOR INSERT
  TO authenticated
  WITH CHECK (public.is_family_owner(auth.uid(), family_id));

CREATE POLICY "Owners can update family members"
  ON public.family_members FOR UPDATE
  TO authenticated
  USING (public.is_family_owner(auth.uid(), family_id));

CREATE POLICY "Owners can delete family members"
  ON public.family_members FOR DELETE
  TO authenticated
  USING (public.is_family_owner(auth.uid(), family_id));

-- RLS Policies for budgets
CREATE POLICY "Members can view family budgets"
  ON public.budgets FOR SELECT
  TO authenticated
  USING (family_id = public.get_family_id_for_user(auth.uid()));

CREATE POLICY "Owners can insert budgets"
  ON public.budgets FOR INSERT
  TO authenticated
  WITH CHECK (public.is_family_owner(auth.uid(), family_id));

CREATE POLICY "Owners can update budgets"
  ON public.budgets FOR UPDATE
  TO authenticated
  USING (public.is_family_owner(auth.uid(), family_id));

CREATE POLICY "Owners can delete budgets"
  ON public.budgets FOR DELETE
  TO authenticated
  USING (public.is_family_owner(auth.uid(), family_id));

-- RLS Policies for categories
CREATE POLICY "Members can view categories"
  ON public.categories FOR SELECT
  TO authenticated
  USING (budget_id IN (SELECT id FROM public.budgets WHERE family_id = public.get_family_id_for_user(auth.uid())));

CREATE POLICY "Owners can insert categories"
  ON public.categories FOR INSERT
  TO authenticated
  WITH CHECK (budget_id IN (SELECT id FROM public.budgets WHERE family_id = public.get_family_id_for_user(auth.uid()) AND public.is_family_owner(auth.uid(), family_id)));

CREATE POLICY "Owners can update categories"
  ON public.categories FOR UPDATE
  TO authenticated
  USING (budget_id IN (SELECT id FROM public.budgets WHERE family_id = public.get_family_id_for_user(auth.uid()) AND public.is_family_owner(auth.uid(), family_id)));

CREATE POLICY "Owners can delete categories"
  ON public.categories FOR DELETE
  TO authenticated
  USING (budget_id IN (SELECT id FROM public.budgets WHERE family_id = public.get_family_id_for_user(auth.uid()) AND public.is_family_owner(auth.uid(), family_id)));

-- RLS Policies for transactions
CREATE POLICY "Members can view family transactions"
  ON public.transactions FOR SELECT
  TO authenticated
  USING (budget_id IN (SELECT id FROM public.budgets WHERE family_id = public.get_family_id_for_user(auth.uid())));

CREATE POLICY "Members can insert transactions"
  ON public.transactions FOR INSERT
  TO authenticated
  WITH CHECK (budget_id IN (SELECT id FROM public.budgets WHERE family_id = public.get_family_id_for_user(auth.uid())));

CREATE POLICY "Members can update own transactions"
  ON public.transactions FOR UPDATE
  TO authenticated
  USING (member_id IN (SELECT id FROM public.family_members WHERE user_id = auth.uid()));

CREATE POLICY "Owners can delete transactions"
  ON public.transactions FOR DELETE
  TO authenticated
  USING (budget_id IN (SELECT id FROM public.budgets WHERE family_id = public.get_family_id_for_user(auth.uid()) AND public.is_family_owner(auth.uid(), family_id)));

-- Trigger function: auto-create family, budget, categories on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  new_family_id UUID;
  new_budget_id UUID;
BEGIN
  -- Create family
  INSERT INTO public.families (name, owner_id)
  VALUES ('My Family', NEW.id)
  RETURNING id INTO new_family_id;

  -- Create owner as first member
  INSERT INTO public.family_members (family_id, user_id, display_name, avatar_color, role)
  VALUES (new_family_id, NEW.id, COALESCE(NEW.raw_user_meta_data->>'display_name', 'Owner'), '#3B82F6', 'owner');

  -- Create default budget
  INSERT INTO public.budgets (family_id, name, monthly_limit, currency)
  VALUES (new_family_id, 'Monthly Budget', 3000, 'USD')
  RETURNING id INTO new_budget_id;

  -- Create starter categories
  INSERT INTO public.categories (budget_id, name, type, color, icon) VALUES
    (new_budget_id, 'Income', 'income', '#4CAF50', 'trending-up'),
    (new_budget_id, 'General', 'expense', '#f44336', 'shopping-bag');

  RETURN NEW;
END;
$$;

-- Create trigger on auth.users
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();
