import { useEffect, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import {
  getCurrentFocusStreak,
  getDailyFocusMinutes,
  getLocalDateKey,
  hasQualifiedToday,
  type FocusStreakSession,
} from "@/lib/focusStreak";

/**
 * Browser notifications:
 * - Daily focus reminders
 * - Daily goal celebrations
 * - Streak milestones based on at least 30 saved focus minutes per day
 */
export function useFocusNotifications() {
  const { user } = useAuth();
  const checkedToday = useRef(false);

  useEffect(() => {
    if (!user) return;
    if (checkedToday.current) return;
    if (!("Notification" in window)) return;
    if (Notification.permission !== "granted") return;
    if (localStorage.getItem("achara-notifications") === "false") return;

    checkedToday.current = true;

    const check = async () => {
      const now = new Date();
      const today = getLocalDateKey(now);

      const { data: sessions, error: sessionsError } = await supabase
        .from("focus_sessions")
        .select("focus_duration, cycles_completed, created_at")
        .eq("user_id", user.id);

      if (sessionsError) {
        console.error("Unable to load focus sessions for notifications", sessionsError);
        return;
      }

      const savedSessions = (sessions || []) as FocusStreakSession[];

      // Sum every saved session for the student's local calendar day.
      const todayMinutes = getDailyFocusMinutes(savedSessions, today);

      // Daily goal
      const { data: goalData } = await supabase
        .from("focus_goals")
        .select("target_minutes")
        .eq("user_id", user.id)
        .eq("date", today)
        .maybeSingle();

      const targetMinutes = goalData?.target_minutes || 120;

      if (todayMinutes === 0) {
        notify(
          "🪷 Time to focus!",
          `Your daily goal is ${targetMinutes} minutes. Start a focus session to stay on track.`
        );
      } else if (todayMinutes >= targetMinutes) {
        const celebratedKey = `achara-goal-celebrated-${today}`;

        if (!localStorage.getItem(celebratedKey)) {
          localStorage.setItem(celebratedKey, "true");
          notify(
            "🎉 Daily Goal Reached!",
            `You've focused for ${todayMinutes} minutes today. Amazing work!`
          );
        }
      }

      // A day qualifies only after at least 30 saved focus minutes.
      // Partial and incomplete sessions count if they were saved.
      if (hasQualifiedToday(savedSessions, now)) {
        const streak = getCurrentFocusStreak(savedSessions, now);
        const milestones = [3, 7, 14, 30, 60, 100];

        if (milestones.includes(streak)) {
          const milestoneKey = `achara-streak-${streak}`;

          if (!localStorage.getItem(milestoneKey)) {
            localStorage.setItem(milestoneKey, "true");
            notify(
              "🔥 Streak Milestone!",
              `${streak}-day focus streak! You've earned today's streak by saving at least 30 minutes.`
            );
          }
        }
      }
    };

    const timeout = window.setTimeout(check, 3000);
    return () => window.clearTimeout(timeout);
  }, [user]);
}

function notify(title: string, body: string) {
  try {
    new Notification(title, {
      body,
      icon: "/pwa-192x192.png",
      badge: "/pwa-192x192.png",
    });
  } catch {
    // Notifications may be unavailable in some browser contexts.
  }
}
