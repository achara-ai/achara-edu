import { useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Play, Pause, RotateCcw, Volume2, Music, Save } from "lucide-react";
import { cn, formatDuration } from "@/lib/utils";
import { playSound } from "@/lib/soundEffects";
import { useStudyAudio } from "@/contexts/StudyAudioContext";
import { useAuth } from "@/contexts/AuthContext";
import { useFocusTimer } from "@/contexts/FocusTimerContext";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import {readLearning,saveLearning,validateLog,day,uid} from "@/lib/learningProgress";
import { persistNextWeekTarget } from "@/lib/focusGoals";
import AudioControlPanel from "./AudioControlPanel";
import BreathingExercise from "./BreathingExercise";

import SessionDetails,{type Details} from "./SessionDetails";
import {readAcademic} from "@/lib/academicProfile";
interface FocusTimerProps {
  focusDuration?: number;
  breakDuration?: number;
  cycles?: number;
  presetName?: string;
  onComplete?: () => void;
  onSaved?: () => void;
}

const FocusTimer = ({
  focusDuration = 25,
  breakDuration = 5,
  cycles = 4,
  presetName = "Pomodoro",
  onComplete,
  onSaved,
}: FocusTimerProps) => {
  const [showAudioPanel, setShowAudioPanel] = useState(false);
  const [detailsOpen,setDetailsOpen]=useState(false);
  const [saving, setSaving] = useState(false);
  const [justSaved, setJustSaved] = useState(false);
  const { ambient, lofi } = useStudyAudio();
  const { user } = useAuth();
  const timer = useFocusTimer();
  const { state, timeLeft, currentCycle, isRunning, config } = timer;

  const totalSeconds = state === "break" ? config.breakDuration * 60 : config.focusDuration * 60;
  const progress = totalSeconds > 0 ? ((totalSeconds - timeLeft) / totalSeconds) * 100 : 0;
  const audioActive = ambient.activeSound !== "none" || lofi.isPlaying;
  const lastCompletionId = useRef(timer.completionId);

  useEffect(() => {
    if (timer.completionId === 0 || timer.completionId === lastCompletionId.current) return;
    lastCompletionId.current = timer.completionId;
    playSound("sessionComplete");
    ambient.stop();
    lofi.stop();
    onComplete?.();
  }, [ambient, lofi, onComplete, timer.completionId]);

  // The provider owns the countdown. These props remain part of the public API for existing callers.
  void focusDuration;
  void breakDuration;
  void cycles;
  void presetName;

  const minutesStudied = useMemo(() => {
    const fullCycles = currentCycle - 1;
    let partial = 0;
    if (state === "focus") {
      partial = Math.floor((config.focusDuration * 60 - timeLeft) / 60);
    } else if (state === "break" || state === "complete") {
      partial = config.focusDuration;
    }
    if (state === "complete") return config.focusDuration * config.cycles;
    return fullCycles * config.focusDuration + partial;
  }, [config, currentCycle, state, timeLeft]);

  const saveNow = async (details:Details) => {
    if (!user) {
      toast.error("Please sign in to save your study time");
      return;
    }
    if (minutesStudied < 1) {
      toast("Study for at least a minute before saving");
      return;
    }
    setSaving(true);
    try {
      const { error } = await supabase.from("focus_sessions").insert({
        ...details,
        user_id: user.id,
        focus_duration: minutesStudied,
        break_duration: config.breakDuration,
        cycles_target: config.cycles,
        cycles_completed: 1,
        preset_name: config.presetName,
        ambient_sound: ambient.activeSound !== "none" ? ambient.activeSound : null,
        lofi_used: lofi.isPlaying,
        completed: state === "complete",
      });
      if (error) throw error;
      if (state === "complete") {
        try {
          const nextTarget = await persistNextWeekTarget(user.id);
          toast.success(`Saved ${formatDuration(minutesStudied)}. Next week's goal is ${formatDuration(nextTarget)} 🌸`);
        } catch {
          toast.success(`Saved ${formatDuration(minutesStudied)} to your history and daily goal 🌸`);
          toast.error("Your session saved, but next week's goal couldn't update.");
        }
      } else {
        toast.success(`Saved ${formatDuration(minutesStudied)} to your history and daily goal 🌸`);
      }
      onSaved?.();
      // Saving wraps up the session: the timer goes back to its starting state
      // and the save button returns to "Save session".
      timer.resetTimer();
      setJustSaved(true);setDetailsOpen(false);
    } catch (error) {
      console.error("Focus session save failed", (error as {code?:string})?.code || "unknown");
      throw new Error("Could not save");
    } finally {
      setSaving(false);
    }
  };

  useEffect(() => {
    if (!justSaved) return;
    const timeout = setTimeout(() => setJustSaved(false), 1800);
    return () => clearTimeout(timeout);
  }, [justSaved]);

  const toggleTimer = () => {
    playSound(timer.isRunning ? "sessionStop" : "sessionStart");
    timer.toggleTimer();
    if (timer.isRunning) {
      ambient.stop();
      lofi.stop();
    }
  };

  const reset = () => {
    if (state !== "idle") playSound("sessionStop");
    timer.resetTimer();
    ambient.stop();
    lofi.stop();
  };

  const circumference = 2 * Math.PI * 120;
  const strokeDashoffset = circumference - (progress / 100) * circumference;

  return (
    <div className="flex flex-col items-center gap-6">
      {detailsOpen&&<SessionDetails minutes={minutesStudied} subjects={readAcademic(user?.id||"").subjects} initial={{study_source:"self",subject:"Unknown",topic:"",confidence:null}} onSave={saveNow} onDiscard={()=>{setDetailsOpen(false);timer.resetTimer()}}/>}
      <div className="relative w-72 h-72">
        <svg className="w-full h-full transform -rotate-90">
          <circle cx="144" cy="144" r="120" fill="none" stroke="hsl(var(--muted))" strokeWidth="8" />
          <motion.circle
            cx="144" cy="144" r="120" fill="none"
            stroke={state === "break" ? "hsl(var(--sage-green))" : "hsl(var(--lotus-pink))"}
            strokeWidth="8" strokeLinecap="round"
            strokeDasharray={circumference} strokeDashoffset={strokeDashoffset}
            initial={false}
            animate={{ strokeDashoffset }}
            transition={{ duration: 0.5, ease: "easeOut" }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <AnimatePresence mode="wait">
            <motion.div key={state} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="text-center">
              <span className={cn("text-xs font-medium uppercase tracking-wider", state === "focus" && "text-primary", state === "break" && "text-sage-dark", state === "idle" && "text-muted-foreground")}>
                {state === "idle" && "Ready"}
                {state === "focus" && "Focus"}
                {state === "break" && "Break"}
                {state === "complete" && "Complete!"}
              </span>
            </motion.div>
          </AnimatePresence>
          <motion.span className="text-5xl font-light text-foreground mt-2 font-serif" key={timeLeft}>
            {`${Math.floor(timeLeft / 60).toString().padStart(2, "0")}:${(timeLeft % 60).toString().padStart(2, "0")}`}
          </motion.span>
          <span className="text-sm text-muted-foreground mt-2">Cycle {currentCycle} of {config.cycles}</span>
        </div>
      </div>

      <AnimatePresence>
        {state === "break" && isRunning && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
            <BreathingExercise />
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex items-center gap-4">
        <motion.button onClick={reset} className="p-4 rounded-2xl glass-card hover:shadow-lotus transition-all" whileTap={{ scale: 0.95 }} aria-label="Stop timer">
          <RotateCcw className="w-6 h-6 text-muted-foreground" />
        </motion.button>
        <motion.button onClick={toggleTimer} className={cn("p-6 rounded-full shadow-glow transition-all", state === "break" ? "focus-gradient" : "lotus-gradient")} whileTap={{ scale: 0.95 }} whileHover={{ scale: 1.05 }} aria-label={isRunning ? "Pause timer" : "Start timer"}>
          {isRunning ? <Pause className="w-8 h-8 text-primary-foreground" /> : <Play className="w-8 h-8 text-primary-foreground ml-1" />}
        </motion.button>
        <motion.button onClick={() => setShowAudioPanel(!showAudioPanel)} className={cn("p-4 rounded-2xl glass-card hover:shadow-lotus transition-all", audioActive && "ring-2 ring-primary/40")} whileTap={{ scale: 0.95 }} aria-label="Study sounds">
          {audioActive ? <Volume2 className="w-6 h-6 text-primary" /> : <Music className="w-6 h-6 text-muted-foreground" />}
        </motion.button>
      </div>

      <motion.button onClick={()=>{if(minutesStudied<1){toast("Study for at least a minute before saving");return}timer.pauseTimer();setDetailsOpen(true)}} disabled={saving} className={cn("flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-medium transition-all", "lotus-gradient text-primary-foreground shadow-lotus disabled:opacity-60")} whileTap={{ scale: 0.95 }}>
        <Save className="w-4 h-4" />
        {saving ? "Saving…" : justSaved ? "Saved ✓" : `Save session${minutesStudied > 0 ? ` (${minutesStudied} min)` : ""}`}
      </motion.button>

      <div className="flex items-center gap-2">
        {Array.from({ length: config.cycles }).map((_, i) => (
          <motion.div key={i} className={cn("w-3 h-3 rounded-full transition-all", i < currentCycle ? "lotus-gradient" : "bg-muted")} animate={{ scale: i === currentCycle - 1 && isRunning ? [1, 1.2, 1] : 1 }} transition={{ repeat: Infinity, duration: 2 }} />
        ))}
      </div>

      <AnimatePresence>
        {showAudioPanel && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden w-full flex justify-center">
            <AudioControlPanel ambient={ambient} lofi={lofi} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default FocusTimer;