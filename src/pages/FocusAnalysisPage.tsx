import {MINIMUM_STREAK_MINUTES,getDailyFocusMinutes,getLocalDateKey} from "@/lib/focusStreak";
import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, TrendingUp, Target, Sparkles, Flame } from "lucide-react";
import { useNavigate } from "react-router-dom";
import AppLayout from "@/components/layout/AppLayout";
import FocusAnalytics from "@/components/focus/FocusAnalytics";
import SEO from "@/components/SEO";
import { cn, formatDuration } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { getNextWeekStartISO, getWeekStartDate, getWeekStartISO, suggestWeeklyTarget } from "@/lib/focusGoals";

import StudyCalendar from "@/components/focus/StudyCalendar";
interface Session {
  id: string;
  focus_duration: number;
  break_duration: number;
  cycles_target: number;
  cycles_completed: number;
  preset_name: string | null;
  beats_preset: string | null;
  ambient_sound: string | null;
  lofi_used: boolean;
  completed: boolean;
  created_at: string;
}

const minutesOf = (s: Session) => s.focus_duration * s.cycles_completed;

const FocusAnalysisPage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [sessions, setSessions] = useState<Session[]>([]);
  const [loading, setLoading] = useState(true);
  const [weeklyTarget, setWeeklyTarget] = useState(600);
  const [dailyTarget, setDailyTarget] = useState(90);
  const [dailyTargetInput, setDailyTargetInput] = useState("90");
  const [nextWeekTarget, setNextWeekTarget] = useState(600);
  const [savingTarget, setSavingTarget] = useState(false);
  const thisWeekStart = useMemo(() => {const d=new Date();d.setHours(0,0,0,0);d.setDate(d.getDate()-6);return d}, []);
  const lastWeekStart = useMemo(() => {
    const date = new Date(thisWeekStart);
    date.setDate(date.getDate() - 7);
    return date;
  }, [thisWeekStart]);
  const nextWeekStart = useMemo(() => {
    const date = new Date(thisWeekStart);
    date.setDate(date.getDate() + 7);
    return date;
  }, [thisWeekStart]);

  useEffect(() => {
    if (!user) return;
    const load = async () => {
      const since = new Date();
      since.setDate(since.getDate() - 60);
      const currentWeekKey = getWeekStartISO(thisWeekStart);
      const nextWeekKey = getWeekStartISO(nextWeekStart);
      const followingWeekKey = getNextWeekStartISO(nextWeekStart);
      const todayKey = getLocalDateKey(new Date());
  const streakRemaining = Math.max(0, MINIMUM_STREAK_MINUTES-getDailyFocusMinutes(sessions,todayKey));
      const [{ data: sess }, { data: currentGoal }, { data: nextGoal }, { data: todayGoal }] = await Promise.all([
        supabase
          .from("focus_sessions")
          .select("*")
          .eq("user_id", user.id)
          .gte("created_at", since.toISOString())
          .order("created_at", { ascending: false }),
        supabase
          .from("focus_goals")
          .select("weekly_target_minutes")
          .eq("user_id", user.id)
          .gte("date", currentWeekKey)
          .lt("date", nextWeekKey)
          .order("date", { ascending: false })
          .limit(1)
          .maybeSingle(),
        supabase
          .from("focus_goals")
          .select("weekly_target_minutes")
          .eq("user_id", user.id)
          .eq("date", nextWeekKey)
          .maybeSingle(),
        supabase.from("study_daily_targets").select("target_minutes").eq("user_id", user.id).eq("target_date", todayKey).maybeSingle(),
      ]);
      const loadedSessions = (sess as Session[]) ?? [];
      setSessions(loadedSessions);
      if (currentGoal?.weekly_target_minutes) setWeeklyTarget(currentGoal.weekly_target_minutes);
      if (todayGoal?.target_minutes) { setDailyTarget(todayGoal.target_minutes); setDailyTargetInput(String(todayGoal.target_minutes)); }
      const thisCompletedMinutes = loadedSessions
        .filter((session) => session.completed && new Date(session.created_at) >= thisWeekStart)
        .reduce((sum, session) => sum + minutesOf(session), 0);
      const lastCompletedMinutes = loadedSessions
        .filter((session) => {
          const date = new Date(session.created_at);
          return session.completed && date >= lastWeekStart && date < thisWeekStart;
        })
        .reduce((sum, session) => sum + minutesOf(session), 0);
      setNextWeekTarget(nextGoal?.weekly_target_minutes ?? suggestWeeklyTarget(thisCompletedMinutes, lastCompletedMinutes));
      setLoading(false);
    };
    load();
  }, [user, thisWeekStart, lastWeekStart, nextWeekStart]);

  const thisWeekMinutes = useMemo(
    () =>
      sessions
        .filter((s) => new Date(s.created_at) >= thisWeekStart && new Date(s.created_at) < nextWeekStart)
        .reduce((sum, s) => sum + minutesOf(s), 0),
    [sessions, thisWeekStart, nextWeekStart]
  );

  const lastWeekMinutes = useMemo(
    () =>
      sessions
        .filter((s) => {
          const d = new Date(s.created_at);
          return d >= lastWeekStart && d < thisWeekStart;
        })
        .reduce((sum, s) => sum + minutesOf(s), 0),
    [sessions, lastWeekStart, thisWeekStart]
  );

  const studyDaysThisWeek = useMemo(
    () =>
      new Set(
        sessions
          .filter((s) => new Date(s.created_at) >= thisWeekStart && new Date(s.created_at) < nextWeekStart)
          .map((s) => new Date(s.created_at).toDateString())
      ).size,
    [sessions, thisWeekStart, nextWeekStart]
  );

  const trend =
    lastWeekMinutes === 0
      ? thisWeekMinutes > 0
        ? 100
        : 0
      : Math.round(((thisWeekMinutes - lastWeekMinutes) / lastWeekMinutes) * 100);

  // Suggested target for next week: grow gently from the better of last two weeks
  const suggestedTarget = useMemo(() => {
    return suggestWeeklyTarget(thisWeekMinutes, lastWeekMinutes);
  }, [thisWeekMinutes, lastWeekMinutes]);

  const insight = useMemo(() => {
    if (thisWeekMinutes === 0)
      return "A fresh week is waiting. One short session today is enough to begin.";
    if (thisWeekMinutes >= weeklyTarget)
      return "You've reached this week's target — beautiful consistency. Time to gently raise the bar.";
    if (trend > 0)
      return `You're studying ${trend}% more than last week. Keep this rhythm and the target is within reach.`;
    if (studyDaysThisWeek <= 2)
      return "Your minutes are fine, but the days are few. Shorter sessions spread across more days will feel easier.";
    return "You're slightly behind last week. Try one extra session on your calmest day.";
  }, [thisWeekMinutes, weeklyTarget, trend, studyDaysThisWeek]);

  const applySuggestedTarget = async () => {
    if (!user) return;
    setSavingTarget(true);
    const { error } = await supabase.from("focus_goals").upsert(
      { user_id: user.id, date: getWeekStartISO(nextWeekStart), weekly_target_minutes: suggestedTarget },
      { onConflict: "user_id,date" }
    );
    setSavingTarget(false);
    if (error) {
      toast.error("Couldn't set the new target — please try again");
      return;
    }
    setNextWeekTarget(suggestedTarget);
    toast.success(`Next week's target: ${formatDuration(suggestedTarget)} 🌸`);
  };

  const todayKey = getLocalDateKey(new Date());
  const streakRemaining = Math.max(0, MINIMUM_STREAK_MINUTES-getDailyFocusMinutes(sessions,todayKey));
  const todayMinutes = sessions.filter(s => getLocalDateKey(s.created_at) === todayKey).reduce((sum, s) => sum + minutesOf(s), 0);
  const dayProgress = Math.min((todayMinutes / Math.max(dailyTarget, 1)) * 100, 100);
  const saveDailyTarget = async () => {
    if (!user) return;
    const minutes = Number(dailyTargetInput);
    if (!Number.isInteger(minutes) || minutes < 0 || minutes > 1440) return toast.error("Enter a daily target between 0 and 1440 minutes");
    const { error } = await supabase.from("study_daily_targets").upsert({ user_id: user.id, target_date: todayKey, target_minutes: minutes, source: "student" }, { onConflict: "user_id,target_date" });
    if (error) return toast.error("Couldn't save daily target");
    setDailyTarget(minutes); toast.success("Daily target saved");
  };
  const weekProgress = Math.min((thisWeekMinutes / weeklyTarget) * 100, 100);

  return (
    <AppLayout>
      <SEO
        title="Study Analysis — weekly progress & targets | Āchāra"
        description="See your day-to-day study progress, weekly trends and a gently rising target for the week ahead."
        path="/focus/analysis"
      />
      <div className="min-h-screen px-6 pt-8 pb-24">
        <header className="flex items-center gap-3 mb-6">
          <button
            onClick={() => navigate("/focus")}
            className="p-2.5 rounded-2xl glass-card hover:shadow-lotus transition-all"
            aria-label="Back to Focus"
          >
            <ArrowLeft className="w-5 h-5 text-muted-foreground" />
          </button>
          <div>
            <h1 className="text-2xl font-serif font-semibold text-foreground">Analysis</h1>
            <p className="text-muted-foreground text-sm">Your progress, day by day</p>
          </div>
        </header>

        {/* Daily target */}
        <section className="glass-card rounded-2xl p-5 mb-5">
          <div className="flex items-center justify-between mb-3"><span className="text-sm font-medium text-foreground flex items-center gap-2"><Target className="w-4 h-4 text-primary" /> Today</span><span className="text-sm text-muted-foreground">{formatDuration(todayMinutes)} / {formatDuration(dailyTarget)}</span></div>
          <div className="w-full h-3 rounded-full bg-muted overflow-hidden mb-3"><div className="h-full rounded-full lotus-gradient transition-all" style={{ width: `${dayProgress}%` }} /></div>
          <div className="flex gap-2"><input aria-label="Daily target in minutes" type="number" min="0" max="1440" value={dailyTargetInput} onChange={e => setDailyTargetInput(e.target.value)} className="w-28 rounded-xl bg-muted px-3 py-2 text-sm text-foreground"/><span className="self-center text-xs text-muted-foreground">target minutes</span><button onClick={saveDailyTarget} className="ml-auto px-3 py-2 rounded-xl lotus-gradient text-primary-foreground text-sm">Save daily target</button></div>
        </section>

        {!loading && <p className="text-xs text-muted-foreground flex items-center gap-2 mb-5"><Flame className="w-4 h-4 text-primary"/>{streakRemaining===0?'Today’s streak goal is complete.':`${streakRemaining} minutes remaining for today’s streak goal.`}</p>}
        {/* Weekly target */}
        <section className="glass-card rounded-2xl p-5 mb-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm font-medium text-foreground flex items-center gap-2">
              <Target className="w-4 h-4 text-primary" /> This Week
            </span>
            <span className="text-sm text-muted-foreground">
              {formatDuration(thisWeekMinutes)} / {formatDuration(weeklyTarget)}
            </span>
          </div>
          <div className="w-full h-3 rounded-full bg-muted overflow-hidden mb-2">
            <div
              className={cn(
                "h-full rounded-full transition-all duration-700",
                thisWeekMinutes >= weeklyTarget ? "focus-gradient" : "lotus-gradient"
              )}
              style={{ width: `${weekProgress}%` }}
            />
          </div>
          <div className="flex justify-between text-xs text-muted-foreground">
            <span>{studyDaysThisWeek} study days</span>
            <span className="flex items-center gap-1">
              <TrendingUp className="w-3 h-3" />
              {trend >= 0 ? `+${trend}%` : `${trend}%`} vs last week
            </span>
          </div>
        </section>

        <StudyCalendar sessions={sessions}/>
        <button className="text-primary text-sm mb-4" onClick={()=>navigate("/study/analysis")}>View Study Analysis →</button>
        {/* Charts */}
        {loading ? (
          <div className="glass-card rounded-2xl p-8 text-center text-sm text-muted-foreground">
            Loading your progress…
          </div>
        ) : false ? (
          <div className="glass-card rounded-2xl p-8 text-center">
            <Flame className="w-6 h-6 text-primary mx-auto mb-3" />
            <p className="text-sm text-muted-foreground">
              Save a study session in the timer and your progress will appear here.
            </p>
          </div>
        ) : (
          <FocusAnalytics sessions={sessions} />
        )}
      </div>
    </AppLayout>
  );
};

export default FocusAnalysisPage;
