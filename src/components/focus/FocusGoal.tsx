import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Target, Minus, Plus } from "lucide-react";
import { cn, formatDuration } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

interface FocusGoalProps {
  completedMinutesToday: number;
}

const FocusGoal = ({ completedMinutesToday }: FocusGoalProps) => {
  const { user } = useAuth();
  const [targetMinutes, setTargetMinutes] = useState(120);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!user) return;
    const loadGoal = async () => {
      const today = new Date().toISOString().split("T")[0];
      const { data } = await supabase
        .from("focus_goals")
        .select("target_minutes")
        .eq("user_id", user.id)
        .eq("date", today)
        .maybeSingle();
      if (data) setTargetMinutes(data.target_minutes);
    };
    loadGoal();
  }, [user]);

  const updateGoal = async (newTarget: number) => {
    if (!user || newTarget < 15) return;
    setTargetMinutes(newTarget);
    setSaving(true);
    const today = new Date().toISOString().split("T")[0];
    await supabase.from("focus_goals").upsert(
      { user_id: user.id, target_minutes: newTarget, date: today },
      { onConflict: "user_id,date" }
    );
    setSaving(false);
  };

  const progress = Math.min((completedMinutesToday / targetMinutes) * 100, 100);
  const goalReached = completedMinutesToday >= targetMinutes;

  return (
    <motion.div
      className="glass-card rounded-2xl p-5"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.25 }}
    >
      <div className="flex items-center justify-between mb-3">
        <span className="text-sm font-medium text-foreground flex items-center gap-2">
          <Target className="w-4 h-4 text-primary" /> Daily Goal
        </span>
        <div className="flex items-center gap-2">
          <button
            onClick={() => updateGoal(targetMinutes - 15)}
            className="w-7 h-7 rounded-full bg-muted flex items-center justify-center hover:bg-muted/70 transition-all"
          >
            <Minus className="w-3 h-3 text-muted-foreground" />
          </button>
          <span className="text-sm font-medium text-foreground w-16 text-center">
            {formatDuration(targetMinutes)}
          </span>
          <button
            onClick={() => updateGoal(targetMinutes + 15)}
            className="w-7 h-7 rounded-full bg-muted flex items-center justify-center hover:bg-muted/70 transition-all"
          >
            <Plus className="w-3 h-3 text-muted-foreground" />
          </button>
        </div>
      </div>

      {/* Progress bar */}
      <div className="w-full h-3 rounded-full bg-muted overflow-hidden mb-2">
        <motion.div
          className={cn("h-full rounded-full", goalReached ? "focus-gradient" : "lotus-gradient")}
          initial={{ width: 0 }}
          animate={{ width: `${progress}%` }}
          transition={{ duration: 0.8, ease: "easeOut" }}
        />
      </div>

      <div className="flex justify-between text-xs text-muted-foreground">
        <span>{formatDuration(completedMinutesToday)} done</span>
        <span className={cn(goalReached && "text-primary font-medium")}>
          {goalReached
            ? "🎉 Goal reached!"
            : `${formatDuration(targetMinutes - completedMinutesToday)} to go`}
        </span>
      </div>
    </motion.div>
  );
};

export default FocusGoal;
