import { createClient } from "https://esm.sh/@supabase/supabase-js@2.95.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    const today = new Date();
    const day = today.getUTCDate();
    const monthKey = `${today.getUTCFullYear()}-${String(today.getUTCMonth() + 1).padStart(2, "0")}`;
    const dateStr = `${monthKey}-${String(day).padStart(2, "0")}`;
    const monthStart = `${monthKey}-01`;

    const { data: entries, error } = await supabase
      .from("recurring_income")
      .select("*")
      .eq("is_active", true)
      .eq("day_of_month", day);

    if (error) throw error;

    let inserted = 0;
    let autoSaved = 0;
    for (const e of entries || []) {
      // Find or create an Income category for this budget
      const { data: cats } = await supabase
        .from("categories")
        .select("*")
        .eq("budget_id", e.budget_id)
        .eq("type", "income")
        .limit(1);

      let categoryId = cats?.[0]?.id;
      if (!categoryId) {
        const { data: newCat } = await supabase
          .from("categories")
          .insert({ budget_id: e.budget_id, name: "Income", type: "income", color: "#4CAF50", icon: "trending-up" })
          .select()
          .single();
        categoryId = newCat?.id;
      }
      if (!categoryId) continue;

      // Idempotency tag
      const tag = `[recurring:${e.id}:${monthKey}]`;
      const { data: existing } = await supabase
        .from("transactions")
        .select("id")
        .eq("budget_id", e.budget_id)
        .gte("date", monthStart)
        .ilike("description", `%${tag}%`)
        .limit(1);

      if (existing && existing.length > 0) continue;

      const { error: insErr } = await supabase.from("transactions").insert({
        budget_id: e.budget_id,
        member_id: e.member_id,
        category_id: categoryId,
        amount: e.amount,
        description: `${e.name} ${tag}`,
        date: dateStr,
      });
      if (insErr) continue;
      inserted++;

      // Apply auto-savings if configured
      if (e.autosave_kind && e.autosave_kind !== "none" && e.autosave_goal_id) {
        const incomeAmt = Number(e.amount);
        let transfer =
          e.autosave_kind === "percent"
            ? (Number(e.autosave_value) / 100) * incomeAmt
            : Number(e.autosave_value);
        // edge case: cap at the income amount
        transfer = Math.max(0, Math.min(transfer, incomeAmt));
        if (transfer > 0) {
          const { data: goal } = await supabase
            .from("savings_goals")
            .select("current_amount")
            .eq("id", e.autosave_goal_id)
            .single();
          if (goal) {
            await supabase
              .from("savings_goals")
              .update({ current_amount: Number(goal.current_amount) + transfer })
              .eq("id", e.autosave_goal_id);
            autoSaved++;
          }
        }
      }
    }

    return new Response(
      JSON.stringify({ ok: true, day, processed: entries?.length || 0, inserted, autoSaved }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  } catch (e) {
    return new Response(JSON.stringify({ error: (e as Error).message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
