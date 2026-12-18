import { useState, useEffect } from "react";
import { History, Timer, Music, Video, ArrowRight, LineChart } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import AppLayout from "@/components/layout/AppLayout";
import FocusGoal from "@/components/focus/FocusGoal";
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import SEO from "@/components/SEO";

const sections = [
  {
    icon: Timer,
    label: "Timer",
    path: "/focus/timer",
    description: "Pomodoro, Deep Focus, Quick Session, Custom",
  },
  {
    icon: Music,
    label: "Study Music",
    path: "/focus/music",
    description: "Your tracks, binaural beats & ambient sounds",
  },
  {
    icon: LineChart,
    label: "Analysis",
    path: "/focus/analysis",
    description: "Your day-to-day progress & weekly targets",
  },
  {
    icon: Video,
    label: "Meetings",
    path: "/focus/meetings",
    description: "Study together on a live call",
  },
];

const FocusPage = () => {
  const [completedMinutesToday, setCompletedMinutesToday] = useState(0);
  const { user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!user) return;
    const loadTodayMinutes = async () => {
      const todayStart = new Date();
      todayStart.setHours(0, 0, 0, 0);
      const { data } = await supabase
        .from("focus_sessions")
        .select("focus_duration, cycles_completed")
        .eq("user_id", user.id)
        .gte("created_at", todayStart.toISOString());
      if (data) {
        const total = data.reduce(
          (sum, session) => sum + session.focus_duration * session.cycles_completed,
          0
        );
        setCompletedMinutesToday(total);
      }
    };
    loadTodayMinutes();
  }, [user]);

  return (
    <AppLayout>
      <SEO
        title="Focus — Timer, study music & meetings | Āchāra"
        description="Your calm focus space: Pomodoro and deep-work timers, study music, and live study meetings."
        path="/focus"
      />
      <div className="achara-focus max-w-5xl mx-auto min-h-screen px-4 sm:px-6 pt-8 pb-24">
        <header className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-3xl font-serif font-semibold text-foreground">Focus</h1>
            <p className="text-muted-foreground text-sm">Choose how you want to study today</p>
          </div>
          <button
            onClick={() => navigate("/focus/history")}
            className="p-3 rounded-2xl glass-card hover:shadow-lotus transition-all"
            aria-label="Focus history"
          >
            <History className="w-5 h-5 text-muted-foreground" />
          </button>
        </header>

        <div className="mb-8">
          <FocusGoal completedMinutesToday={completedMinutesToday} />
        </div>

        <section>
          <h2 className="text-sm font-medium text-muted-foreground mb-4 uppercase tracking-wider">
            Focus Tools
          </h2>
          <div className="grid grid-cols-1 gap-3">
            {sections.map((section) => {
              const Icon = section.icon;
              return (
                <Link
                  key={section.path}
                  to={section.path}
                  className={cn(
                    "glass-card rounded-2xl p-4 flex items-center gap-4",
                    "hover:shadow-glow hover:-translate-y-1 transition-all duration-300 group"
                  )}
                >
                  <div className="w-12 h-12 rounded-xl lotus-gradient flex items-center justify-center">
                    <Icon className="w-6 h-6 text-primary-foreground" />
                  </div>
                  <div className="flex-1">
                    <h3 className="font-medium text-foreground">{section.label}</h3>
                    <p className="text-sm text-muted-foreground">{section.description}</p>
                  </div>
                  <ArrowRight className="w-5 h-5 text-muted-foreground group-hover:text-primary group-hover:translate-x-2 transition-all duration-300" />
                </Link>
              );
            })}
          </div>
        </section>

        <div className="mt-8 p-4 rounded-2xl bg-secondary/30 border border-secondary/50">
          <p className="text-sm text-secondary-foreground text-center">
            💡 Put your phone face-down to minimize distractions
          </p>
        </div>
      </div>
    </AppLayout>
  );
};

export default FocusPage;
