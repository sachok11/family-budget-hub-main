
-- 1. Soft-delete columns
ALTER TABLE public.families ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ;
ALTER TABLE public.family_members ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ;

-- 2. Update get_family_id_for_user to ignore soft-deleted families
CREATE OR REPLACE FUNCTION public.get_family_id_for_user(_user_id uuid)
RETURNS uuid
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT id FROM public.families WHERE owner_id = _user_id AND deleted_at IS NULL
  UNION
  SELECT fm.family_id FROM public.family_members fm
    JOIN public.families f ON f.id = fm.family_id
    WHERE fm.user_id = _user_id AND fm.deleted_at IS NULL AND f.deleted_at IS NULL
  LIMIT 1
$$;

-- 3. New helper: is_family_member (any non-deleted member of the family)
CREATE OR REPLACE FUNCTION public.is_family_member(_user_id uuid, _family_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.families f
      WHERE f.id = _family_id AND f.deleted_at IS NULL
        AND (
          f.owner_id = _user_id
          OR EXISTS (
            SELECT 1 FROM public.family_members fm
            WHERE fm.family_id = _family_id AND fm.user_id = _user_id AND fm.deleted_at IS NULL
          )
        )
  )
$$;

-- 4. Recurring income: auto-savings columns
ALTER TABLE public.recurring_income
  ADD COLUMN IF NOT EXISTS autosave_goal_id UUID,
  ADD COLUMN IF NOT EXISTS autosave_kind TEXT NOT NULL DEFAULT 'none',
  ADD COLUMN IF NOT EXISTS autosave_value NUMERIC NOT NULL DEFAULT 0;

-- 5. Budgets: month-end sweep columns
ALTER TABLE public.budgets
  ADD COLUMN IF NOT EXISTS month_end_sweep_kind TEXT NOT NULL DEFAULT 'none',
  ADD COLUMN IF NOT EXISTS month_end_sweep_value NUMERIC NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS month_end_sweep_goal_id UUID;

-- 6. Validation triggers (instead of CHECK constraints)
CREATE OR REPLACE FUNCTION public.validate_recurring_income()
RETURNS TRIGGER LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF NEW.autosave_kind NOT IN ('none','fixed','percent') THEN
    RAISE EXCEPTION 'autosave_kind must be none, fixed, or percent';
  END IF;
  IF NEW.day_of_month < 1 OR NEW.day_of_month > 31 THEN
    RAISE EXCEPTION 'day_of_month must be between 1 and 31';
  END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS trg_validate_recurring_income ON public.recurring_income;
CREATE TRIGGER trg_validate_recurring_income
  BEFORE INSERT OR UPDATE ON public.recurring_income
  FOR EACH ROW EXECUTE FUNCTION public.validate_recurring_income();

CREATE OR REPLACE FUNCTION public.validate_budget_sweep()
RETURNS TRIGGER LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF NEW.month_end_sweep_kind NOT IN ('none','remainder','percent_income','fixed') THEN
    RAISE EXCEPTION 'month_end_sweep_kind invalid';
  END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS trg_validate_budget_sweep ON public.budgets;
CREATE TRIGGER trg_validate_budget_sweep
  BEFORE INSERT OR UPDATE ON public.budgets
  FOR EACH ROW EXECUTE FUNCTION public.validate_budget_sweep();

-- =============================================================
-- 7. FLATTEN RLS — any member can CUD on family resources
-- =============================================================

-- families: hide soft-deleted; allow members to view; only owner can update/delete
DROP POLICY IF EXISTS "Users can view their own family" ON public.families;
CREATE POLICY "Users can view their own family" ON public.families FOR SELECT TO authenticated
  USING (
    deleted_at IS NULL AND (
      owner_id = auth.uid()
      OR id IN (SELECT family_id FROM public.family_members WHERE user_id = auth.uid() AND deleted_at IS NULL)
    )
  );

DROP POLICY IF EXISTS "Owners can update their family" ON public.families;
CREATE POLICY "Owners can update their family" ON public.families FOR UPDATE TO authenticated
  USING (owner_id = auth.uid());

-- Allow owners to soft-delete (DELETE policy not needed; we UPDATE deleted_at)

-- budgets: members can do everything
DROP POLICY IF EXISTS "Members can view family budgets" ON public.budgets;
DROP POLICY IF EXISTS "Owners can insert budgets" ON public.budgets;
DROP POLICY IF EXISTS "Owners can update budgets" ON public.budgets;
DROP POLICY IF EXISTS "Owners can delete budgets" ON public.budgets;

CREATE POLICY "Members view budgets" ON public.budgets FOR SELECT TO authenticated
  USING (public.is_family_member(auth.uid(), family_id));
CREATE POLICY "Members insert budgets" ON public.budgets FOR INSERT TO authenticated
  WITH CHECK (public.is_family_member(auth.uid(), family_id));
CREATE POLICY "Members update budgets" ON public.budgets FOR UPDATE TO authenticated
  USING (public.is_family_member(auth.uid(), family_id));
CREATE POLICY "Members delete budgets" ON public.budgets FOR DELETE TO authenticated
  USING (public.is_family_member(auth.uid(), family_id));

-- categories
DROP POLICY IF EXISTS "Members can view categories" ON public.categories;
DROP POLICY IF EXISTS "Owners can insert categories" ON public.categories;
DROP POLICY IF EXISTS "Owners can update categories" ON public.categories;
DROP POLICY IF EXISTS "Owners can delete categories" ON public.categories;

CREATE POLICY "Members view categories" ON public.categories FOR SELECT TO authenticated
  USING (budget_id IN (SELECT id FROM public.budgets WHERE public.is_family_member(auth.uid(), family_id)));
CREATE POLICY "Members insert categories" ON public.categories FOR INSERT TO authenticated
  WITH CHECK (budget_id IN (SELECT id FROM public.budgets WHERE public.is_family_member(auth.uid(), family_id)));
CREATE POLICY "Members update categories" ON public.categories FOR UPDATE TO authenticated
  USING (budget_id IN (SELECT id FROM public.budgets WHERE public.is_family_member(auth.uid(), family_id)));
CREATE POLICY "Members delete categories" ON public.categories FOR DELETE TO authenticated
  USING (budget_id IN (SELECT id FROM public.budgets WHERE public.is_family_member(auth.uid(), family_id)));

-- recurring_income
DROP POLICY IF EXISTS "Members can view recurring income" ON public.recurring_income;
DROP POLICY IF EXISTS "Members can insert recurring income" ON public.recurring_income;
DROP POLICY IF EXISTS "Members can update recurring income" ON public.recurring_income;
DROP POLICY IF EXISTS "Owners can delete recurring income" ON public.recurring_income;

CREATE POLICY "Members view recurring income" ON public.recurring_income FOR SELECT TO authenticated
  USING (budget_id IN (SELECT id FROM public.budgets WHERE public.is_family_member(auth.uid(), family_id)));
CREATE POLICY "Members insert recurring income" ON public.recurring_income FOR INSERT TO authenticated
  WITH CHECK (budget_id IN (SELECT id FROM public.budgets WHERE public.is_family_member(auth.uid(), family_id)));
CREATE POLICY "Members update recurring income" ON public.recurring_income FOR UPDATE TO authenticated
  USING (budget_id IN (SELECT id FROM public.budgets WHERE public.is_family_member(auth.uid(), family_id)));
CREATE POLICY "Members delete recurring income" ON public.recurring_income FOR DELETE TO authenticated
  USING (budget_id IN (SELECT id FROM public.budgets WHERE public.is_family_member(auth.uid(), family_id)));

-- savings_goals
DROP POLICY IF EXISTS "Members can view savings goals" ON public.savings_goals;
DROP POLICY IF EXISTS "Members can insert savings goals" ON public.savings_goals;
DROP POLICY IF EXISTS "Members can update savings goals" ON public.savings_goals;
DROP POLICY IF EXISTS "Owners can delete savings goals" ON public.savings_goals;

CREATE POLICY "Members view savings goals" ON public.savings_goals FOR SELECT TO authenticated
  USING (budget_id IN (SELECT id FROM public.budgets WHERE public.is_family_member(auth.uid(), family_id)));
CREATE POLICY "Members insert savings goals" ON public.savings_goals FOR INSERT TO authenticated
  WITH CHECK (budget_id IN (SELECT id FROM public.budgets WHERE public.is_family_member(auth.uid(), family_id)));
CREATE POLICY "Members update savings goals" ON public.savings_goals FOR UPDATE TO authenticated
  USING (budget_id IN (SELECT id FROM public.budgets WHERE public.is_family_member(auth.uid(), family_id)));
CREATE POLICY "Members delete savings goals" ON public.savings_goals FOR DELETE TO authenticated
  USING (budget_id IN (SELECT id FROM public.budgets WHERE public.is_family_member(auth.uid(), family_id)));

-- transactions: members can view/insert/update/delete
DROP POLICY IF EXISTS "Members can view family transactions" ON public.transactions;
DROP POLICY IF EXISTS "Members can insert transactions" ON public.transactions;
DROP POLICY IF EXISTS "Members can update own transactions" ON public.transactions;
DROP POLICY IF EXISTS "Owners can delete transactions" ON public.transactions;

CREATE POLICY "Members view transactions" ON public.transactions FOR SELECT TO authenticated
  USING (budget_id IN (SELECT id FROM public.budgets WHERE public.is_family_member(auth.uid(), family_id)));
CREATE POLICY "Members insert transactions" ON public.transactions FOR INSERT TO authenticated
  WITH CHECK (budget_id IN (SELECT id FROM public.budgets WHERE public.is_family_member(auth.uid(), family_id)));
CREATE POLICY "Members update transactions" ON public.transactions FOR UPDATE TO authenticated
  USING (budget_id IN (SELECT id FROM public.budgets WHERE public.is_family_member(auth.uid(), family_id)));
CREATE POLICY "Members delete transactions" ON public.transactions FOR DELETE TO authenticated
  USING (budget_id IN (SELECT id FROM public.budgets WHERE public.is_family_member(auth.uid(), family_id)));

-- family_members: any member can view & rename; only owner can add/remove others
DROP POLICY IF EXISTS "Members can view family members" ON public.family_members;
DROP POLICY IF EXISTS "Owners can insert family members" ON public.family_members;
DROP POLICY IF EXISTS "Owners can update family members" ON public.family_members;
DROP POLICY IF EXISTS "Owners can delete family members" ON public.family_members;

CREATE POLICY "Members view family members" ON public.family_members FOR SELECT TO authenticated
  USING (deleted_at IS NULL AND public.is_family_member(auth.uid(), family_id));
CREATE POLICY "Owners insert family members" ON public.family_members FOR INSERT TO authenticated
  WITH CHECK (public.is_family_owner(auth.uid(), family_id));
CREATE POLICY "Members update family members" ON public.family_members FOR UPDATE TO authenticated
  USING (public.is_family_member(auth.uid(), family_id));
CREATE POLICY "Owners delete family members" ON public.family_members FOR DELETE TO authenticated
  USING (public.is_family_owner(auth.uid(), family_id));
