import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { ArrowLeft, Clock, Flame, BarChart3, Music, TrendingUp, List } from "lucide-react";
import { useNavigate } from "react-router-dom";
import AppLayout from "@/components/layout/AppLayout";
import FocusAnalytics from "@/components/focus/FocusAnalytics";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { cn, formatDuration } from "@/lib/utils";
import SEO from "@/components/SEO";
import { getCurrentFocusStreak } from "@/lib/focusStreak";

interface FocusSession {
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

type Tab = "history" | "analytics";

const FocusHistoryPage = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [sessions, setSessions] = useState<FocusSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<Tab>("analytics");

  useEffect(() => {
    if (!user) return;
    const load = async () => {
      const { data } = await supabase
        .from("focus_sessions")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(200);
      setSessions((data as FocusSession[]) || []);
      setLoading(false);
    };
    load();
  }, [user]);

  // Stats
  const totalMinutes = sessions.reduce((sum, s) => sum + s.focus_duration * s.cycles_completed, 0);
  const completedSessions = sessions.filter((s) => s.completed).length;

  const presetCounts: Record<string, number> = {};
  sessions.forEach((s) => {
    if (s.preset_name) presetCounts[s.preset_name] = (presetCounts[s.preset_name] || 0) + 1;
  });
  const topPreset = Object.entries(presetCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || "—";

  const streak = getCurrentFocusStreak(sessions);

  const formatDate = (iso: string) => {
    const d = new Date(iso);
    return d.toLocaleDateString(undefined, { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
  };

  return (
    <AppLayout>
      <SEO title={`Focus History — Track your sessions | Āchāra`} description={`Review your past focus sessions and study streaks in Āchāra to stay motivated and improve consistency.`} path="/focus/history" />
      <div className="min-h-screen px-6 pt-8 pb-24">
        {/* Header */}
        <motion.header
          className="flex items-center gap-3 mb-6"
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <button onClick={() => navigate("/focus")} className="p-2 rounded-xl glass-card">
            <ArrowLeft className="w-5 h-5 text-foreground" />
          </button>
          <div>
            <h1 className="text-2xl font-serif font-semibold text-foreground">Focus Insights</h1>
            <p className="text-sm text-muted-foreground">Your productivity journey</p>
          </div>
        </motion.header>

        {/* Tab Switcher */}
        <motion.div
          className="flex items-center gap-2 mb-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.05 }}
        >
          {([
            { key: "analytics" as Tab, label: "Analytics", icon: TrendingUp },
            { key: "history" as Tab, label: "History", icon: List },
          ]).map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              onClick={() => setTab(key)}
              className={cn(
                "flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-medium transition-all",
                tab === key
                  ? "lotus-gradient text-primary-foreground shadow-lotus"
                  : "glass-card text-muted-foreground hover:text-foreground"
              )}
            >
              <Icon className="w-4 h-4" />
              {label}
            </button>
          ))}
        </motion.div>

        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="glass-card rounded-2xl p-4 h-20 animate-pulse" />
            ))}
          </div>
        ) : tab === "analytics" ? (
          <FocusAnalytics sessions={sessions} />
        ) : (
          <>
            {/* Stats Grid */}
            <motion.div
              className="grid grid-cols-2 gap-3 mb-8"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.1 }}
            >
              <div className="glass-card rounded-2xl p-4 text-center">
                <Clock className="w-5 h-5 text-primary mx-auto mb-1" />
                <p className="text-2xl font-serif text-foreground">{formatDuration(totalMinutes)}</p>
                <p className="text-xs text-muted-foreground">Total Study Time</p>
              </div>
              <div className="glass-card rounded-2xl p-4 text-center">
                <span className="achara-streak-flame block mx-auto mb-1" aria-hidden="true" style={{fontSize:`${streak>=25?40:streak>=15?34:streak>=5?28:22}px`}}>🔥</span>
                <p className="text-2xl font-serif text-foreground">{streak}</p>
                <p className="text-xs text-muted-foreground">Day Streak</p>
              </div>
              <div className="glass-card rounded-2xl p-4 text-center">
                <BarChart3 className="w-5 h-5 text-primary mx-auto mb-1" />
                <p className="text-2xl font-serif text-foreground">{completedSessions}</p>
                <p className="text-xs text-muted-foreground">Completed</p>
              </div>
              <div className="glass-card rounded-2xl p-4 text-center">
                <Music className="w-5 h-5 text-primary mx-auto mb-1" />
                <p className="text-lg font-serif text-foreground truncate">{topPreset}</p>
                <p className="text-xs text-muted-foreground">Top Preset</p>
              </div>
            </motion.div>

            {/* Session List */}
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
              <h2 className="text-sm font-medium text-muted-foreground uppercase tracking-wider mb-4">Recent Sessions</h2>
              {sessions.length === 0 ? (
                <div className="glass-card rounded-2xl p-8 text-center">
                  <p className="text-muted-foreground">No focus sessions yet. Start your first one!</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {sessions.map((session) => (
                    <motion.div key={session.id} className="glass-card rounded-2xl p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-sm font-medium text-foreground">{session.preset_name || "Custom"}</span>
                        <span className={cn(
                          "text-xs px-2 py-0.5 rounded-full",
                          session.completed ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"
                        )}>
                          {session.completed ? "✓ Completed" : "Partial"}
                        </span>
                      </div>
                      <div className="flex items-center gap-4 text-xs text-muted-foreground">
                        <span>{formatDuration(session.focus_duration)} × {session.cycles_completed}/{session.cycles_target} cycles</span>
                        {session.beats_preset && <span>🎧 {session.beats_preset}</span>}
                        {session.ambient_sound && <span>🌿 {session.ambient_sound}</span>}
                        {session.lofi_used && <span>📻 Lo-fi</span>}
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">{formatDate(session.created_at)}</p>
                    </motion.div>
                  ))}
                </div>
              )}
            </motion.div>
          </>
        )}
      </div>
    </AppLayout>
  );
};

export default FocusHistoryPage;
