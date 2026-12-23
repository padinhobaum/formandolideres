// Reads one week of Clima de Turma answers for the coordination. The client acts as the caller, so row-level
// security decides what comes back; the admin check here only turns "nothing" into a clear refusal.
import type { SupabaseClient } from "@supabase/supabase-js";

import { apiError } from "@/lib/api-route";
import { type ClimateRow, mondayOf, shiftWeek } from "@/lib/climate-report";
import { climateWeekStart } from "@/lib/climate-week";

const PAGE = 1000;

export async function requireAdminCaller(supabase: SupabaseClient, userId: string): Promise<void> {
  const { data, error } = await supabase.from("user_roles").select("role").eq("user_id", userId).eq("role", "admin");
  if (error) throw error;
  if (data.length === 0) throw apiError(403, "Only the coordination sees the results");
}

/** The Monday asked for, never later than the week open now. */
export function resolveWeek(asked: string | undefined): { weekStart: string; currentWeekStart: string } {
  const currentWeekStart = climateWeekStart();
  const weekStart = asked ? mondayOf(asked) : currentWeekStart;
  return { weekStart: weekStart > currentWeekStart ? currentWeekStart : weekStart, currentWeekStart };
}

async function weekRows(supabase: SupabaseClient, weekStart: string): Promise<ClimateRow[]> {
  const rows: ClimateRow[] = [];
  for (;;) {
    const { data, error } = await supabase
      .from("class_climate_responses")
      .select("id, user_id, class_name, mood_score, comment, created_at")
      .eq("week_start", weekStart)
      .order("id", { ascending: true })
      .range(rows.length, rows.length + PAGE - 1);
    if (error) throw error;
    rows.push(...(data as ClimateRow[]));
    if (data.length === 0 || data.length < PAGE) return rows;
  }
}

async function leaderNames(supabase: SupabaseClient, userIds: string[]): Promise<Record<string, string>> {
  const names: Record<string, string> = {};
  for (let start = 0; start < userIds.length; start += 100) {
    const { data, error } = await supabase
      .from("profiles")
      .select("user_id, full_name")
      .in("user_id", userIds.slice(start, start + 100));
    if (error) throw error;
    for (const profile of data as { user_id: string; full_name: string | null }[]) {
      if (profile.full_name) names[profile.user_id] = profile.full_name;
    }
  }
  return names;
}

export async function readClimateWeek(supabase: SupabaseClient, weekStart: string) {
  const [current, previous] = await Promise.all([
    weekRows(supabase, weekStart),
    weekRows(supabase, shiftWeek(weekStart, -1)),
  ]);
  const names = await leaderNames(supabase, [...new Set(current.map((row) => row.user_id))]);
  return { current, previous, names };
}
