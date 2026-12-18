import { useState, useEffect, lazy, Suspense } from "react";
import { motion } from "framer-motion";
import { Plus, Calendar, Filter } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import AppLayout from "@/components/layout/AppLayout";
import { parseRoutineCommand, routinePayloads, isTaskDue } from "@/lib/copilotActions";
import TaskItem, { Task } from "@/components/routines/TaskItem";
const VoiceButton = lazy(() => import("@/components/voice/VoiceButton"));
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import SEO from "@/components/SEO";

const filters = ["All", "Today", "Daily", "Incomplete"];

const RoutinesPage = () => {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [completedDates,setCompletedDates] = useState<Set<string>>(new Set());
  const [showAddTask, setShowAddTask] = useState(false);
  const [draftTitle, setDraftTitle] = useState("");
  const [draftTime, setDraftTime] = useState("18:00");
  const [draftRepeat, setDraftRepeat] = useState("today");
  const [draftDays, setDraftDays] = useState<number[]>([]);
  const [addingTask, setAddingTask] = useState(false);
  const [activeFilter, setActiveFilter] = useState("All");
  const [isVoiceActive, setIsVoiceActive] = useState(false);
  const [loading, setLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState(new Date().toLocaleDateString("en-CA"));
  const { toast } = useToast();
  const { user } = useAuth();

  // Load tasks from database
  useEffect(() => {
    if (!user) {
      setTasks([]);
      setCompletedDates(new Set());
      setLoading(false);
      return;
    }
    let cancelled = false;
    const fetchTasks = async () => {
      const { data, error } = await supabase
        .from("tasks")
        .select("*")
        .eq("user_id", user?.id)
        .order("scheduled_date", { ascending: true });
      if (cancelled) return;
      if (error) {
        if (import.meta.env.DEV) console.error("Failed to load tasks:", error);
        toast({ title: "Couldn't load routines", description: "Please try again.", variant: "destructive" });
      } else {
        setTasks(
          (data || []).map((t) => ({
            id: t.id,
            title: t.title,
            time: t.time || undefined,
            repeat: (t.repeat as Task["repeat"]) || "today",
            completed: t.completed,
            category: t.category || undefined,
            scheduledDate: t.scheduled_date || undefined,
            recurrenceDays: t.recurrence_days || [],
          }))
        );
      }
      const {data:done,error:completionsError}=await supabase.from('task_completions').select('task_id').eq('user_id',user.id).eq('on_date',selectedDate);
      if(!cancelled&&!completionsError)setCompletedDates(new Set((done||[]).map(row=>row.task_id)));
      setLoading(false);

      // Check for voice command params after tasks load
      let raw: string | null = null;
      try {
        raw = sessionStorage.getItem("achara-voice-params");
        if (raw) sessionStorage.removeItem("achara-voice-params");
      } catch {
        // Voice task handoff is optional when session storage is unavailable.
      }
      if (raw) {
        try {
          const parsed: unknown = JSON.parse(raw);
          const params = typeof parsed === "object" && parsed !== null && "task" in parsed
            ? parsed as { task?: unknown }
            : null;
          const structured = typeof params?.task === 'string' ? parseRoutineCommand(params.task) : null;
          if (structured && user?.id) {
            const { data: inserted, error: insertErr } = await supabase
              .from("tasks")
              .insert(routinePayloads(structured,user.id))
              .select();
            const newTask = inserted?.[0];
            if (!insertErr && newTask) {
              setTasks((prev) => [
                {
                  id: newTask.id,
                  title: newTask.title,
                  time: newTask.time || undefined,
                  repeat: (newTask.repeat as Task["repeat"]) || "today",
                  completed: newTask.completed,
                  category: newTask.category || undefined,
                  scheduledDate: newTask.scheduled_date || new Date().toLocaleDateString("en-CA"),
                  recurrenceDays: newTask.recurrence_days || [],
                },
                ...prev,
              ]);
              toast({ title: "Task Added", description: `"${structured.title}" scheduled for ${structured.time}.` });
            }
          }
        } catch (error) {
          if (import.meta.env.DEV) console.warn("Could not process the saved voice task", error);
        }
      }
    };
    void fetchTasks();
    return () => { cancelled = true; };
  }, [user, toast, selectedDate]);

  useEffect(()=>{
    const refresh = async()=>{if(!user)return;const {data}=await supabase.from('tasks').select('*').eq('user_id',user.id);
      if(data)setTasks(data.map(t=>({id:t.id,title:t.title,time:t.time||undefined,repeat:(t.repeat as Task['repeat'])||'today',completed:t.completed,scheduledDate:t.scheduled_date||undefined,recurrenceDays:t.recurrence_days||[]})));
      const {data:done}=await supabase.from('task_completions').select('task_id').eq('user_id',user.id).eq('on_date',selectedDate);
      if(done)setCompletedDates(new Set(done.map(row=>row.task_id)));};
    window.addEventListener('achara:routines-changed',refresh);
    return()=>window.removeEventListener('achara:routines-changed',refresh);
  },[user,selectedDate]);

  const toggleTask = async (id:string)=>{
    if(!user)return;
    const task=tasks.find(t=>t.id===id);if(!task)return;
    if(task.repeat&&task.repeat!=='today'){
      const checked=completedDates.has(id);
      const result=checked
        ? await supabase.from('task_completions').delete().eq('task_id',id).eq('user_id',user.id).eq('on_date',selectedDate)
        : await supabase.from('task_completions').insert({task_id:id,user_id:user.id,on_date:selectedDate});
      if(result.error){toast({title:'Could not update recurring task',description:result.error.message,variant:'destructive'});return;}
      setCompletedDates(previous=>{const next=new Set(previous);if(checked)next.delete(id);else next.add(id);return next;});return;
    }
    const value=!task.completed;
    const {error}=await supabase.from('tasks').update({completed:value}).eq('id',id).eq('user_id',user.id);
    if(error){toast({title:'Could not update task',variant:'destructive'});return;}
    setTasks(prev=>prev.map(t=>t.id===id?{...t,completed:value}:t));
  };

  const handleVoiceCommand = async (text: string) => {
    if (!user || !text.trim()) return;
    const parsed = parseRoutineCommand(text);
    if (!parsed) { toast({ title: 'Say the task and time', description:'Example: Football at 6 PM',variant:'destructive' }); return; }
    const {data,error}=await supabase.from('tasks').insert(routinePayloads(parsed,user.id)).select();
    if(error){toast({title:'Failed to save routine',description:error.message,variant:'destructive'});return;}
    setTasks(previous=>[...(data||[]).map(t=>({id:t.id,title:t.title,time:t.time||undefined,
      repeat:(t.repeat as Task['repeat'])||'today',completed:t.completed,
      scheduledDate:t.scheduled_date||selectedDate,recurrenceDays:t.recurrence_days||[]})),...previous]);
    toast({title:'Routine saved',description:`${parsed.title} at ${parsed.time}`});
  };

  const handleAddTask = async () => {
    if (!draftTitle.trim() || !user || addingTask) return;
    setAddingTask(true);
    if(draftRepeat==='selected'&&!draftDays.length){toast({title:'Select at least one day',variant:'destructive'});setAddingTask(false);return;}
    const payloads=[{title:draftTitle.trim(),time:draftTime||null,
      repeat:draftRepeat==='selected'?'custom':draftRepeat,
      recurrence_days:draftRepeat==='selected'?draftDays:[],
      reminder_enabled:true,reminder_minutes_before:5,
      completed:false,user_id:user.id,scheduled_date:selectedDate}];
    const { data, error } = await supabase.from("tasks").insert(payloads).select();
    setAddingTask(false);
    if (error || !data) {
      toast({ title: "Failed to add task", description: error?.message, variant: "destructive" });
      return;
    }
    setTasks(previous => [...data.map(t => ({ id:t.id, title:t.title, time:t.time || undefined,
      repeat:(t.repeat as Task["repeat"]) || "today", completed:t.completed,
      scheduledDate:t.scheduled_date || selectedDate, recurrenceDays:t.recurrence_days || [] })), ...previous]);
    setShowAddTask(false);
    setDraftTitle("");
    toast({ title: "Task added" });
  };

  const isCompleted=(task:Task)=>task.repeat&&task.repeat!=='today'?completedDates.has(task.id):task.completed;
  const visibleTodayTasks=tasks.filter(task=>isTaskDue(task,selectedDate));
  const filteredTasks=visibleTodayTasks.filter(task=>{
    if(activeFilter==='Today'||activeFilter==='All')return true;
    if(activeFilter==='Daily')return task.repeat==='daily';
    if(activeFilter==='Incomplete')return !isCompleted(task);
    return true;
  });
  const completedCount=visibleTodayTasks.filter(isCompleted).length;

  return (
    <AppLayout>
      <SEO title={`Routines — Daily habits & tasks | Āchāra`} description={`Plan your day with Āchāra. Add tasks, build routines, and stay accountable with a calm, voice-first study companion.`} path="/routines" />
      <div className="achara-routines max-w-5xl mx-auto min-h-screen px-4 sm:px-6 pt-8">
        {/* Header */}
        <motion.header className="mb-6" initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }}>
          <h1 className="text-3xl font-serif font-semibold text-foreground mb-2">My Routines</h1>
          <p className="text-muted-foreground">
            {completedCount} of {visibleTodayTasks.length} tasks completed for this date
          </p>
        </motion.header>

        <section className="glass-card rounded-2xl p-4 mb-5 space-y-2">
          <label className="text-sm font-medium text-foreground" htmlFor="routine-date">Calendar — choose a day</label>
          <input id="routine-date" type="date" value={selectedDate} onChange={e => setSelectedDate(e.target.value)} min={new Date().toLocaleDateString("en-CA")} className="w-full rounded-xl bg-muted px-3 py-2.5 text-foreground" />
          <p className="text-xs text-muted-foreground">Tasks are saved against the selected date. Recurring rules are stored for future calendar expansion.</p>
        </section>

        {/* Progress Bar */}
        <motion.div className="mb-6" initial={{ opacity: 0, scaleX: 0 }} animate={{ opacity: 1, scaleX: 1 }} transition={{ delay: 0.1 }}>
          <div className="h-2 bg-muted rounded-full overflow-hidden">
            <motion.div
              className="h-full lotus-gradient"
              initial={{ width: 0 }}
              animate={{ width: visibleTodayTasks.length ? `${(completedCount / visibleTodayTasks.length) * 100}%` : "0%" }}
              transition={{ delay: 0.3, duration: 0.5 }}
            />
          </div>
        </motion.div>

        {/* Filters */}
        <motion.div className="flex items-center gap-2 mb-6 overflow-x-auto pb-2" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }}>
          {filters.map((filter) => (
            <button
              key={filter}
              onClick={() => setActiveFilter(filter)}
              className={cn(
                "px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-all",
                activeFilter === filter
                  ? "lotus-gradient text-primary-foreground shadow-lotus"
                  : "glass-card text-muted-foreground hover:text-foreground"
              )}
            >
              {filter}
            </button>
          ))}
        </motion.div>

        {/* Voice Input */}
        <motion.div className="glass-card rounded-2xl p-4 mb-6 flex items-center gap-4" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
          <Suspense fallback={<div className="w-10 h-10 rounded-full glass-card animate-pulse" />}>
            <VoiceButton size="sm" onTranscript={handleVoiceCommand} onStateChange={(state) => setIsVoiceActive(state === "listening")} />
          </Suspense>
          <div className="flex-1">
            <p className="text-sm text-foreground font-medium">{isVoiceActive ? "Listening..." : "Add task by voice"}</p>
            <p className="text-xs text-muted-foreground">Say "Add meditation at 6 AM daily"</p>
          </div>
        </motion.div>

        {/* Task List */}
        <motion.div className="space-y-3" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.4 }}>
          {loading ? (
            <p className="text-center text-muted-foreground py-8">Loading tasks...</p>
          ) : filteredTasks.length === 0 ? (
            <p className="text-center text-muted-foreground py-8">No tasks yet. Add one!</p>
          ) : (
            filteredTasks.map((task, index) => (
              <TaskItem key={task.id} task={{...task,completed:isCompleted(task)}} onToggle={toggleTask} index={index} />
            ))
          )}
        </motion.div>

        {/* Add Button */}
        <motion.button
          onClick={() => setShowAddTask(true)}
          aria-label="Add routine task"
          className="fixed right-6 bottom-28 w-14 h-14 rounded-full lotus-gradient shadow-glow flex items-center justify-center"
          whileTap={{ scale: 0.95 }}
          whileHover={{ scale: 1.05 }}
          initial={{ opacity: 0, scale: 0 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.5 }}
        >
          <Plus className="w-6 h-6 text-primary-foreground" />
        </motion.button>
      </div>
      <Dialog open={showAddTask} onOpenChange={setShowAddTask}>
        <DialogContent className="max-w-sm rounded-2xl">
          <DialogHeader><DialogTitle>New study task</DialogTitle></DialogHeader>
          <form onSubmit={e => { e.preventDefault(); void handleAddTask(); }} className="space-y-4">
            <label className="block text-sm">What do you want to do?
              <input autoFocus required maxLength={140} value={draftTitle} onChange={e => setDraftTitle(e.target.value)}
                placeholder="Revise genetics" className="mt-1 w-full rounded-xl bg-muted p-3 text-foreground" />
            </label>
            <label className="block text-sm">At what time?
              <input type="time" value={draftTime} onChange={e => setDraftTime(e.target.value)}
                className="mt-1 w-full rounded-xl bg-muted p-3 text-foreground" />
            </label>
            <label className="block text-sm">Repeat
              <select value={draftRepeat} onChange={e => setDraftRepeat(e.target.value)}
                className="mt-1 w-full rounded-xl bg-muted p-3 text-foreground">
                <option value="today">Only on selected date</option><option value="daily">Daily</option>
                <option value="weekdays">Weekdays</option><option value="selected">Selected weekdays (next 4 weeks)</option>
              </select>
            </label>
            {draftRepeat === "selected" && <div className="flex flex-wrap gap-1" aria-label="Choose weekdays">
              {["Sun","Mon","Tue","Wed","Thu","Fri","Sat"].map((day,i) =>
                <button key={day} type="button" aria-pressed={draftDays.includes(i)}
                  onClick={() => setDraftDays(prev => prev.includes(i) ? prev.filter(x => x !== i) : [...prev,i])}
                  className={`rounded-full px-2 py-2 text-xs ${draftDays.includes(i) ? "bg-primary text-primary-foreground" : "bg-muted"}`}>{day}</button>)}
            </div>}
            <button disabled={!draftTitle.trim() || addingTask} type="submit" className="w-full rounded-xl bg-primary py-3 text-primary-foreground disabled:opacity-50">
              {addingTask ? "Saving…" : "Add task"}
            </button>
          </form>
        </DialogContent>
      </Dialog>
    </AppLayout>
  );
};

export default RoutinesPage;
