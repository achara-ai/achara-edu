import { motion } from "framer-motion";
import { Check, Clock, Repeat, MoreVertical } from "lucide-react";
import { cn } from "@/lib/utils";
import { playSound } from "@/lib/soundEffects";

export interface Task {
  id: string;
  title: string;
  time?: string;
  repeat?: "today" | "daily" | "weekdays" | "custom" | "selected_days";
  completed: boolean;
  category?: string;
  scheduledDate?: string;
  recurrenceDays?:number[];
}

interface TaskItemProps {
  task: Task;
  onToggle?: (id: string) => void;
  onEdit?: (task: Task) => void;
  index?: number;
}

const repeatLabels = {
  today: "Today only",
  daily: "Every day",
  weekdays: "Weekdays",
  custom: "Custom",
  selected_days: "Selected days",
};

const TaskItem = ({ task, onToggle, onEdit, index = 0 }: TaskItemProps) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05 }}
      className={cn(
        "glass-card rounded-2xl p-4 flex items-center gap-4 group transition-all",
        task.completed && "opacity-60"
      )}
    >
      {/* Checkbox */}
      <motion.button
        onClick={() => { if (!task.completed) playSound("taskComplete"); onToggle?.(task.id); }}
        className={cn(
          "w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all",
          task.completed
            ? "bg-secondary border-secondary"
            : "border-primary/40 hover:border-primary"
        )}
        whileTap={{ scale: 0.9 }}
      >
        {task.completed && (
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
          >
            <Check className="w-4 h-4 text-secondary-foreground" />
          </motion.div>
        )}
      </motion.button>

      {/* Content */}
      <div className="flex-1 min-w-0">
        <p className={cn(
          "font-medium text-foreground truncate",
          task.completed && "line-through text-muted-foreground"
        )}>
          {task.title}
        </p>
        <div className="flex items-center gap-3 mt-1">
          {task.time && (
            <span className="flex items-center gap-1 text-xs text-muted-foreground">
              <Clock className="w-3 h-3" />
              {task.time}
            </span>
          )}
          {task.repeat && (
            <span className="flex items-center gap-1 text-xs text-muted-foreground">
              <Repeat className="w-3 h-3" />
              {repeatLabels[task.repeat]}
            </span>
          )}
        </div>
      </div>

      {/* Actions */}
      <motion.button
        onClick={() => onEdit?.(task)}
        className="p-2 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity hover:bg-muted"
        whileTap={{ scale: 0.9 }}
      >
        <MoreVertical className="w-4 h-4 text-muted-foreground" />
      </motion.button>
    </motion.div>
  );
};

export default TaskItem;