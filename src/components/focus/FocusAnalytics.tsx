import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, AreaChart, Area, PieChart, Pie, Cell } from "recharts";
import { cn, formatDuration } from "@/lib/utils";
import { getCurrentFocusStreak, getLocalDateKey } from "@/lib/focusStreak";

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

interface FocusAnalyticsProps {
  sessions: FocusSession[];
}

type TimeRange = "week" | "month";

const CHART_COLORS = [
  "hsl(350, 45%, 75%)",
  "hsl(120, 25%, 65%)",
  "hsl(40, 60%, 75%)",
  "hsl(200, 40%, 65%)",
  "hsl(280, 30%, 70%)",
];

const FocusAnalytics = ({ sessions }: FocusAnalyticsProps) => {
  const [range, setRange] = useState<TimeRange>("week");

  const now = useMemo(() => new Date(), []);
  const daysBack = range === "week" ? 7 : 30;
  const cutoff = useMemo(() => {
    const date = new Date(now);
    date.setHours(0,0,0,0);date.setDate(date.getDate() - daysBack + 1);
    return date;
  }, [now, daysBack]);

  const filtered = useMemo(
    () => sessions.filter((s) => new Date(s.created_at) >= cutoff),
    [sessions, cutoff]
  );

  // Daily focus minutes chart data
  const dailyData = useMemo(() => {
    const map: Record<string, number> = {};
    for (let i = daysBack - 1; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(d.getDate() - i);
      const key = getLocalDateKey(d);
      map[key] = 0;
    }
    filtered.forEach((s) => {
      const key = getLocalDateKey(s.created_at);
      if (map[key] !== undefined) {
        map[key] += s.focus_duration * s.cycles_completed;
      }
    });
    return Object.entries(map).map(([date, minutes]) => ({
      date,
      label: new Date(date).toLocaleDateString(undefined, { weekday: "short", day: "numeric" }),
      minutes,
    }));
  }, [filtered, daysBack, now]);

  // Completion rate
  const completionRate = filtered.length > 0
    ? Math.round((filtered.filter((s) => s.completed).length / filtered.length) * 100)
    : 0;

  // Preset distribution
  const presetData = useMemo(() => {
    const counts: Record<string, number> = {};
    filtered.forEach((s) => {
      const name = s.preset_name || "Custom";
      counts[name] = (counts[name] || 0) + 1;
    });
    return Object.entries(counts)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);
  }, [filtered]);

  // Audio usage stats
  const audioStats = useMemo(() => {
    let beats = 0, ambient = 0, lofi = 0, silent = 0;
    filtered.forEach((s) => {
      if (s.beats_preset) beats++;
      if (s.ambient_sound) ambient++;
      if (s.lofi_used) lofi++;
      if (!s.beats_preset && !s.ambient_sound && !s.lofi_used) silent++;
    });
    return [
      { name: "Binaural", value: beats },
      { name: "Ambient", value: ambient },
      { name: "Lo-fi", value: lofi },
      { name: "Silent", value: silent },
    ].filter((a) => a.value > 0);
  }, [filtered]);

  // Streak: 30 saved focus minutes per local calendar day.
  const streak = useMemo(
    () => getCurrentFocusStreak(sessions, now),
    [sessions, now]
  );

  const totalMinutes = filtered.reduce((s, sess) => s + sess.focus_duration * sess.cycles_completed, 0);
  const avgDaily = daysBack > 0 ? Math.round(totalMinutes / daysBack) : 0;

  // Use CSS variables for dark-mode-aware chart colors
  const isDark = typeof document !== "undefined" && document.documentElement.classList.contains("dark");
  const axisColor = isDark ? "hsl(30, 12%, 65%)" : "hsl(20, 10%, 45%)";
  const primaryStroke = isDark ? "hsl(345, 65%, 65%)" : "hsl(350, 45%, 75%)";
  const gradientStart = primaryStroke;

  const customTooltip = ({ active, payload, label }: { active?: boolean; payload?: Array<{ value?: number }>; label?: string }) => {
    if (!active || !payload?.length) return null;
    return (
      <div className="glass-card rounded-xl px-3 py-2 text-xs shadow-lg border border-border">
        <p className="font-medium text-foreground">{label}</p>
        <p className="text-primary">{formatDuration(payload[0].value)}</p>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Range Toggle */}
      <div className="flex items-center gap-2 justify-center">
        {(["week", "month"] as TimeRange[]).map((r) => (
          <button
            key={r}
            onClick={() => setRange(r)}
            className={cn(
              "px-5 py-2 rounded-full text-sm font-medium transition-all capitalize",
              range === r
                ? "lotus-gradient text-primary-foreground shadow-lotus"
                : "glass-card text-muted-foreground hover:text-foreground"
            )}
          >
            {r === "week" ? "This Week" : "This Month"}
          </button>
        ))}
      </div>

      {/* Summary Cards */}
      <motion.div
        className="grid grid-cols-3 gap-3"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <div className="glass-card rounded-2xl p-3 text-center">
          <p className="text-xl font-serif text-foreground">{formatDuration(totalMinutes)}</p>
          <p className="text-[10px] text-muted-foreground">Total Time</p>
        </div>
        <div className="glass-card rounded-2xl p-3 text-center">
          <p className="text-xl font-serif text-foreground">{formatDuration(avgDaily)}</p>
          <p className="text-[10px] text-muted-foreground">Avg/Day</p>
        </div>
        <div className="glass-card rounded-2xl p-3 text-center">
          <p className="text-xl font-serif text-foreground">{completionRate}%</p>
          <p className="text-[10px] text-muted-foreground">Completion</p>
        </div>
      </motion.div>

      {/* Daily Focus Chart */}
      <motion.div
        className="glass-card rounded-2xl p-4"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
      >
        <h3 className="text-sm font-medium text-foreground mb-3">Daily Focus Time</h3>
        <div className="h-44">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={dailyData}>
              <defs>
                <linearGradient id="focusGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={gradientStart} stopOpacity={0.4} />
                  <stop offset="100%" stopColor={gradientStart} stopOpacity={0.05} />
                </linearGradient>
              </defs>
              <XAxis
                dataKey="label"
                tick={{ fontSize: 10, fill: axisColor }}
                axisLine={false}
                tickLine={false}
                interval={range === "month" ? 6 : 0}
              />
              <YAxis
                tick={{ fontSize: 10, fill: axisColor }}
                axisLine={false}
                tickLine={false}
                width={38}
                tickFormatter={(v: number) => formatDuration(v)}
              />
              <Tooltip content={customTooltip} />
              <Area
                type="monotone"
                dataKey="minutes"
                stroke={primaryStroke}
                strokeWidth={2}
                fill="url(#focusGrad)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </motion.div>

      {/* Preset & Audio Distribution */}
      <div className="grid grid-cols-2 gap-3">
        {/* Preset Pie */}
        <motion.div
          className="glass-card rounded-2xl p-4"
          initial={{ opacity: 0, x: -10 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.2 }}
        >
          <h3 className="text-xs font-medium text-foreground mb-2">Presets Used</h3>
          {presetData.length > 0 ? (
            <>
              <div className="h-28">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={presetData} dataKey="value" cx="50%" cy="50%" outerRadius={45} innerRadius={25}>
                      {presetData.map((_, i) => (
                        <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                      ))}
                    </Pie>
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="space-y-1 mt-1">
                {presetData.slice(0, 3).map((p, i) => (
                  <div key={p.name} className="flex items-center gap-1.5 text-[10px]">
                    <span className="w-2 h-2 rounded-full" style={{ background: CHART_COLORS[i % CHART_COLORS.length] }} />
                    <span className="text-muted-foreground truncate">{p.name}</span>
                    <span className="ml-auto text-foreground font-medium">{p.value}</span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <p className="text-xs text-muted-foreground text-center py-8">No data</p>
          )}
        </motion.div>

        {/* Audio Pie */}
        <motion.div
          className="glass-card rounded-2xl p-4"
          initial={{ opacity: 0, x: 10 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.25 }}
        >
          <h3 className="text-xs font-medium text-foreground mb-2">Audio Preferences</h3>
          {audioStats.length > 0 ? (
            <>
              <div className="h-28">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={audioStats} dataKey="value" cx="50%" cy="50%" outerRadius={45} innerRadius={25}>
                      {audioStats.map((_, i) => (
                        <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                      ))}
                    </Pie>
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="space-y-1 mt-1">
                {audioStats.map((a, i) => (
                  <div key={a.name} className="flex items-center gap-1.5 text-[10px]">
                    <span className="w-2 h-2 rounded-full" style={{ background: CHART_COLORS[i % CHART_COLORS.length] }} />
                    <span className="text-muted-foreground">{a.name}</span>
                    <span className="ml-auto text-foreground font-medium">{a.value}</span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <p className="text-xs text-muted-foreground text-center py-8">No data</p>
          )}
        </motion.div>
      </div>

      {/* Streak Banner */}
      <motion.div
        className="lotus-gradient rounded-2xl p-5 text-center"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
      >
        <div aria-hidden="true" className="achara-streak-flame mx-auto mb-2" style={{fontSize: `${streak>=100?78:streak>=50?68:streak>=25?60:streak>=15?52:streak>=5?43:32}px`,filter:`drop-shadow(0 0 ${Math.min(24,5+streak)}px ${streak>=25?'#facc15':'#fb923c'})`}}>{streak>=100?'👑🔥':streak>=50?'✨🔥':'🔥'}</div>
        <p className="text-primary-foreground/70 text-xs uppercase tracking-wider mb-1">Current Streak</p>
        <p className="text-4xl font-serif text-primary-foreground">{streak}</p>
        <p className="text-primary-foreground/70 text-sm">consecutive days</p>
      </motion.div>
    </div>
  );
};

export default FocusAnalytics;
