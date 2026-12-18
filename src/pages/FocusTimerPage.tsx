import { useEffect, useState } from "react";
import { ArrowLeft, History } from "lucide-react";
import { useNavigate, useSearchParams } from "react-router-dom";
import AppLayout from "@/components/layout/AppLayout";
import FocusTimer from "@/components/focus/FocusTimer";
import { cn, formatDuration } from "@/lib/utils";
import SEO from "@/components/SEO";
import { useFocusTimer } from "@/contexts/FocusTimerContext";
import TimerOverlay, { overlaySupported } from "@/lib/timerOverlay";

const basePresets = [
  { name: "Pomodoro", focus: 25, break: 5, cycles: 4 },
  { name: "Deep Focus", focus: 50, break: 10, cycles: 3 },
  { name: "Quick Session", focus: 15, break: 3, cycles: 2 },
];

const FocusTimerPage = () => {
  const [sessionsCompleted, setSessionsCompleted] = useState(0);
  const [params,setParams]=useSearchParams();
  const [custom, setCustom] = useState(()=>{const defaults={name:"Custom",focus:180,break:5,cycles:4};try{const v=JSON.parse(localStorage.getItem("achara-custom-timer")||"null");return v&&Number.isFinite(v.focus)&&v.focus>=60&&v.focus<=720&&Number.isInteger(v.break)&&v.break>=1&&v.break<=60&&Number.isInteger(v.cycles)&&v.cycles>=1&&v.cycles<=10?{...defaults,focus:v.focus,break:v.break,cycles:v.cycles}:defaults}catch{return defaults}});
  useEffect(()=>{if(params.get("mode")==="stopwatch")setParams({}, {replace:true});if(localStorage.getItem("achara-last-timer-mode")==="stopwatch")localStorage.removeItem("achara-last-timer-mode");},[params,setParams]);
  const timer = useFocusTimer();
  const [selectedName, setSelectedName] = useState(timer.config.presetName);
  const navigate = useNavigate();

  const presets = [...basePresets, custom];
  const selectedPreset = presets.find((p) => p.name === selectedName) ?? presets[0];
  const isCustom = selectedName === "Custom";

  useEffect(() => {
    if (timer.isHydrated && !timer.isRunning && timer.config.presetName !== selectedName) {
      setSelectedName(timer.config.presetName);
    }
  }, [selectedName, timer.config.presetName, timer.isHydrated, timer.isRunning]);

  const selectPreset = (name: string) => {
    if (timer.isRunning) return;
    setParams({});localStorage.setItem("achara-last-timer-mode",name);
    setSelectedName(name);
    const preset = presets.find((item) => item.name === name);
    if (preset) {
      timer.configureTimer({
        focusDuration: preset.focus,
        breakDuration: preset.break,
        cycles: preset.cycles,
        presetName: preset.name,
      });
    }
  };

  const updateCustom = (key: "focus" | "break" | "cycles", value: number) => {
    const limits = { focus: [1, 12], break: [1, 60], cycles: [1, 10] } as const;
    const [min, max] = limits[key];
    const bounded = Math.min(max, Math.max(min, value || min));
    const storedValue = key === "focus" ? Math.round(bounded * 60) : bounded;
    const nextCustom = { ...custom, [key]: storedValue };
    setCustom(nextCustom);localStorage.setItem("achara-custom-timer",JSON.stringify(nextCustom));
    if (!timer.isRunning) {
      timer.configureTimer({
        focusDuration: nextCustom.focus,
        breakDuration: nextCustom.break,
        cycles: nextCustom.cycles,
        presetName: "Custom",
      });
    }
  };

  return (
    <AppLayout>
      <SEO
        title="Focus Timer — Pomodoro & deep work | Āchāra"
        description="Run Pomodoro, deep focus, quick or custom sessions with gentle breaks and calming sounds."
        path="/focus/timer"
      />
      <div className="min-h-screen px-6 pt-8 pb-24">
        <header className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate("/focus")}
              className="p-2.5 rounded-2xl glass-card hover:shadow-lotus transition-all"
              aria-label="Back to Focus"
            >
              <ArrowLeft className="w-5 h-5 text-muted-foreground" />
            </button>
            <div>
              <h1 className="text-2xl font-serif font-semibold text-foreground">Focus Timer</h1>
              <p className="text-muted-foreground text-sm">
                {sessionsCompleted > 0
                  ? `${sessionsCompleted} sessions completed today`
                  : "Time for deep work"}
              </p>
            </div>
          </div>
          <button
            onClick={() => navigate("/focus/history")}
            className="p-3 rounded-2xl glass-card hover:shadow-lotus transition-all"
            aria-label="Focus history"
          >
            <History className="w-5 h-5 text-muted-foreground" />
          </button>
        </header>

        {/* Presets */}
        <div className="flex items-center justify-center gap-2 mb-6 overflow-x-auto pb-2">
          {presets.map((preset) => (
            <button
              key={preset.name}
              onClick={() => selectPreset(preset.name)}
              disabled={timer.isRunning}
              className={cn(
                "px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-all",
                selectedName === preset.name
                  ? "lotus-gradient text-primary-foreground shadow-lotus"
                  : "glass-card text-muted-foreground hover:text-foreground"
              )}
            >
              {preset.name}
            </button>
          ))}
        </div>

        {isCustom && (
          <div className="glass-card rounded-2xl p-4 mb-8 grid grid-cols-3 gap-3">
            {([
              ["focus", "Focus (hours)"],
              ["break", "Break (min)"],
              ["cycles", "Cycles"],
            ] as const).map(([key, label]) => (
              <label key={key} className="text-center">
                <span className="block text-xs text-muted-foreground mb-1">{label}</span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    aria-label={`Decrease ${label}`}
                    disabled={timer.isRunning}
                    onClick={() =>
                      updateCustom(
                        key,
                        (key === "focus" ? custom.focus / 60 : custom[key]) -
                          (key === "focus" ? 0.5 : 1)
                      )
                    }
                    className="h-9 w-9 shrink-0 rounded-xl bg-muted text-foreground text-lg font-medium transition-colors hover:bg-muted/70 disabled:opacity-40"
                  >
                    −
                  </button>
                  <input
                    type="number"
                    value={key === "focus" ? custom.focus / 60 : custom[key]}
                    min={1}
                    max={key === "focus" ? 12 : key === "break" ? 60 : 10}
                    step={key === "focus" ? 0.5 : 1}
                    onChange={(e) => {
                      updateCustom(key, Number.parseFloat(e.target.value));
                    }}
                    className="w-full min-w-0 text-center bg-muted rounded-xl py-2 text-foreground font-serif text-lg outline-none focus:ring-2 focus:ring-primary/40 [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                  />
                  <button
                    type="button"
                    aria-label={`Increase ${label}`}
                    disabled={timer.isRunning}
                    onClick={() =>
                      updateCustom(
                        key,
                        (key === "focus" ? custom.focus / 60 : custom[key]) +
                          (key === "focus" ? 0.5 : 1)
                      )
                    }
                    className="h-9 w-9 shrink-0 rounded-xl bg-muted text-foreground text-lg font-medium transition-colors hover:bg-muted/70 disabled:opacity-40"
                  >
                    +
                  </button>
                </div>
              </label>
            ))}
          </div>
        )}

        {/* Timer */}
        {<FocusTimer
          focusDuration={selectedPreset.focus}
          breakDuration={selectedPreset.break}
          cycles={selectedPreset.cycles}
          presetName={selectedPreset.name}
          onComplete={() => setSessionsCompleted((p) => p + 1)}
        />}

        {overlaySupported() && (
          <button
            type="button"
            onClick={() => TimerOverlay.requestPermission().catch(() => {})}
            className="mt-6 w-full rounded-2xl border border-border bg-card/70 p-4 text-left text-sm text-muted-foreground"
          >
            <span className="block font-medium text-foreground">Show timer over other apps</span>
            Allow Āchāra to keep a small timer bubble on your screen while you use other apps.
          </button>
        )}


        {/* Session Info */}
        <div className="mt-10 glass-card rounded-2xl p-6">
          <h2 className="font-medium text-foreground mb-4">Session Details</h2>
          <div className="grid grid-cols-3 gap-4 text-center">
            <div>
              <p className="text-2xl font-serif text-foreground">{formatDuration(selectedPreset.focus)}</p>
              <p className="text-xs text-muted-foreground">Focus</p>
            </div>
            <div>
              <p className="text-2xl font-serif text-foreground">{selectedPreset.break}</p>
              <p className="text-xs text-muted-foreground">Break (min)</p>
            </div>
            <div>
              <p className="text-2xl font-serif text-foreground">{selectedPreset.cycles}</p>
              <p className="text-xs text-muted-foreground">Cycles</p>
            </div>
          </div>
        </div>
      </div>
    </AppLayout>
  );
};

export default FocusTimerPage;
