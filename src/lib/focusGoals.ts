import { supabase } from "@/integrations/supabase/client";

export const getWeekStartDate = (date: Date) => {
  const start = new Date(date);
  const day = (start.getDay() + 6) % 7;
  start.setDate(start.getDate() - day);
  start.setHours(0, 0, 0, 0);
  return start;
};

const toDateKey = (date: Date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

export const getWeekStartISO = (date: Date) => toDateKey(getWeekStartDate(date));

export const getNextWeekStartISO = (date: Date) => {
  const nextWeek = getWeekStartDate(date);
  nextWeek.setDate(nextWeek.getDate() + 7);
  return toDateKey(nextWeek);
};

export const suggestWeeklyTarget = (thisWeekMinutes: number, lastWeekMinutes: number) => {
  const base = Math.max(thisWeekMinutes, lastWeekMinutes, 120);
  return Math.min(Math.round((base * 1.1) / 15) * 15, 1800);
};

const completedMinutesBetween = async (userId: string, start: Date, end: Date) => {
  const { data, error } = await supabase
    .from("focus_sessions")
    .select("focus_duration, cycles_completed")
    .eq("user_id", userId)
    .eq("completed", true)
    .gte("created_at", start.toISOString())
    .lt("created_at", end.toISOString());

  if (error) throw error;
  return (data ?? []).reduce((total, session) => total + session.focus_duration * session.cycles_completed, 0);
};

export const persistNextWeekTarget = async (userId: string, completedAt = new Date()) => {
  const thisWeekStart = getWeekStartDate(completedAt);
  const lastWeekStart = new Date(thisWeekStart);
  lastWeekStart.setDate(lastWeekStart.getDate() - 7);
  const nextWeekStart = new Date(thisWeekStart);
  nextWeekStart.setDate(nextWeekStart.getDate() + 7);
  const nextWeekEnd = new Date(nextWeekStart);
  nextWeekEnd.setDate(nextWeekEnd.getDate() + 7);

  const [thisWeekMinutes, lastWeekMinutes] = await Promise.all([
    completedMinutesBetween(userId, thisWeekStart, nextWeekStart),
    completedMinutesBetween(userId, lastWeekStart, thisWeekStart),
  ]);
  const target = suggestWeeklyTarget(thisWeekMinutes, lastWeekMinutes);
  const { error } = await supabase.from("focus_goals").upsert(
    { user_id: userId, date: toDateKey(nextWeekStart), weekly_target_minutes: target },
    { onConflict: "user_id,date" }
  );

  if (error) throw error;
  return target;
};