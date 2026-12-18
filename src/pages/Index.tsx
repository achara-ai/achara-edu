import {EarnedProfileFrame} from "@/components/study/ProfileFrame";
import { dailyThought } from "@/lib/dailyThoughts";
import LearningXP from "@/components/study/LearningXP";
import TeacherModeEntry from "@/components/teacher/TeacherModeEntry";
import { useState, useEffect, lazy, Suspense } from "react";
import { motion } from "framer-motion";
const VoiceButton = lazy(() => import("@/components/voice/VoiceButton"));
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { getCurrentFocusStreak } from "@/lib/focusStreak";
import { UserRound, Flame } from "lucide-react";
import AppLayout from "@/components/layout/AppLayout";
import lotusIcon from "@/assets/new-logo.png";
import SEO from "@/components/SEO";
import { Sparkles, ListTodo, Brain, Focus, ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { cn } from "@/lib/utils";
import { useFocusNotifications } from "@/hooks/useFocusNotifications";


const quickActions = [
  {
    icon: ListTodo,
    label: "Add Task",
    path: "/routines",
    description: "Create a new routine"
  },
  {
    icon: Brain,
    label: "Study",
    path: "/study",
    description: "Your learning space"
  },
  {
    icon: Focus,
    label: "Start Focus",
    path: "/focus",
    description: "Begin deep work"
  },
];

const Index = () => {
  const [today, setToday] = useState(() => new Date());
  useEffect(() => { const refresh = () => setToday(new Date()); const timer = window.setInterval(refresh, 1000); window.addEventListener('focus', refresh); return () => { window.clearInterval(timer); window.removeEventListener('focus', refresh); }; }, []);
  const quote = dailyThought('student', today);
  const [lastCommand, setLastCommand] = useState<string>("");
  useFocusNotifications();
  const {user}=useAuth();const [avatar,setAvatar]=useState('');const [streak,setStreak]=useState(0);const [reply,setReply]=useState('');
  useEffect(()=>{if(!user)return;let active=true;const load=async()=>{const [profile,sessions]=await Promise.all([supabase.from('student_profiles').select('avatar_url').eq('user_id',user.id).maybeSingle(),supabase.from('focus_sessions').select('focus_duration,cycles_completed,created_at').eq('user_id',user.id).order('created_at',{ascending:false}).limit(1000)]);if(!active)return;setStreak(getCurrentFocusStreak(sessions.data||[]));const p=profile.data?.avatar_url;if(p&&!/^https?:/.test(p)){const {data}=await supabase.storage.from('profile-avatars').createSignedUrl(p,3600);if(active)setAvatar(data?.signedUrl||'');}else if(active)setAvatar(
      p&&/^https:\/\//.test(p)?p:''
    );};void load();const id=setInterval(load,30000);return()=>{active=false;clearInterval(id);};},[user?.id]);
  useEffect(()=>{const listener=(e:Event)=>setReply((e as CustomEvent).detail.text);window.addEventListener('achara:copilot-response',listener);return()=>window.removeEventListener('achara:copilot-response',listener);},[]);


  const handleTranscript = (text: string) => {
    setLastCommand(text);setReply("");
    window.dispatchEvent(new CustomEvent("achara:copilot-command", { detail: { text } }));
  };

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return "Good morning";
    if (hour < 17) return "Good afternoon";
    return "Good evening";
  };

  return (
    <AppLayout>
      <SEO
        title="Āchāra — Voice-First Study Assistant"
        description="A calm, voice-first AI companion for mindful learning. Generate study materials, manage routines, and focus deeply."
        path="/"
      />
      <div className="achara-home max-w-5xl mx-auto min-h-screen px-4 sm:px-6 pt-8 pb-4">
        {/* Header */}
        <header
          className="flex items-center justify-between mb-8"
        >
          <div className="flex items-center gap-3">
            <motion.img
              src={lotusIcon}
              alt="Āchāra"
              className="w-[30px] h-[30px]"
              width={30}
              height={30}
              loading="eager"
              initial={{ opacity: 0, scale: 0.5, rotate: -30 }}
              animate={{
                opacity: 1,
                scale: 1,
                rotate: 0,
                y: [0, -4, 0],
              }}
              transition={{
                opacity: { type: "spring", stiffness: 200, damping: 15 },
                scale: { type: "spring", stiffness: 200, damping: 15 },
                rotate: { type: "spring", stiffness: 200, damping: 15 },
                y: { duration: 3, repeat: Infinity, ease: "easeInOut", delay: 0.5 },
              }}
              whileHover={{ scale: 1.15, rotate: 10 }}
            />
            <div>
              <h1 className="text-xl font-serif font-semibold text-foreground">Āchāra</h1>
              <p className="text-xs text-muted-foreground">Your mindful companion</p>
            </div>
          </div>
          <div className="flex items-center gap-3"><TeacherModeEntry/><Link to="/focus/analysis" className="flex items-center gap-1 text-sm" aria-label={`${streak} day study streak`}><Flame className={streak>=25?"text-yellow-400 animate-pulse w-7 h-7":streak>=15?"text-orange-400 animate-pulse w-6 h-6":streak>=5?"text-orange-500 w-5 h-5":"text-muted-foreground w-4 h-4"}/>{streak}</Link><LearningXP compact/><Link to="/profile" aria-label="Open your profile" title="My profile" className="flex h-11 w-11 items-center justify-center rounded-full border border-border bg-muted/50 hover:bg-muted focus-visible:ring-2 focus-visible:ring-primary"><EarnedProfileFrame owner={user?.id||"local-guest"}>{avatar?<img src={avatar} onError={()=>setAvatar("")} alt="Profile" className="w-full h-full rounded-full object-cover"/>:<UserRound className="h-5 w-5" />}</EarnedProfileFrame></Link></div>
        </header>

        {/* Greeting */}
        <motion.div
          className="text-center mb-10"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
        >
          <h2 className="text-3xl font-serif font-medium text-foreground mb-2">
            {getGreeting()}
          </h2>
          <p className="text-muted-foreground">
            What would you like to accomplish today?
          </p>
        </motion.div>

        {/* Voice Assistant */}
        <motion.div
          className="flex flex-col items-center mb-12"
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.2 }}
        >
          <Suspense fallback={<div className="w-20 h-20 rounded-full glass-card animate-pulse" />}>
            <VoiceButton
              onTranscript={handleTranscript}
              size="lg"
            />
          </Suspense>

          {lastCommand && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-6 glass-card px-6 py-3 rounded-2xl flex items-center gap-2"
            >
              <Sparkles className="w-4 h-4 text-primary" />
              <span className="text-sm">"{lastCommand}"</span>
            </motion.div>
          )}
        </motion.div>

        {lastCommand&&reply&&<div className="glass-card p-4 rounded-2xl mb-5 whitespace-pre-wrap text-sm">{reply}</div>}
        {/* Quick Actions */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
        >
          <h3 className="text-sm font-medium text-muted-foreground mb-4 uppercase tracking-wider">
            Quick Actions
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
             {quickActions.map((action, index) => {
              const Icon = action.icon;
              return (
                <motion.div
                  key={action.path}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.4 + index * 0.1, type: "spring", stiffness: 200 }}
                >
                  <Link
                    to={action.path}
                    className={cn(
                      "glass-card rounded-2xl p-4 flex items-center gap-4",
                      "hover:shadow-glow hover:-translate-y-1 transition-all duration-300 group"
                    )}
                  >
                    <motion.div
                      className="w-12 h-12 rounded-xl lotus-gradient flex items-center justify-center"
                      whileHover={{ rotate: 5, scale: 1.1 }}
                      whileTap={{ scale: 0.9 }}
                    >
                      <Icon className="w-6 h-6 text-primary-foreground" />
                    </motion.div>
                    <div className="flex-1">
                      <h4 className="font-medium text-foreground">{action.label}</h4>
                      <p className="text-sm text-muted-foreground">{action.description}</p>
                    </div>
                    <ArrowRight className="w-5 h-5 text-muted-foreground group-hover:text-primary group-hover:translate-x-2 transition-all duration-300" />
                  </Link>
                </motion.div>
              );
            })}
          </div>
        </motion.section>


        {/* Daily Progress Hint */}
        <motion.div
          className="mt-8 p-6 rounded-2xl lotus-gradient text-center"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
        >
          <p className="text-primary-foreground/80 text-sm mb-1">Today's Focus</p>
          <p className="text-primary-foreground font-serif text-lg">
            "{quote.text}"
          </p>
          <p className="text-primary-foreground/60 text-sm mt-2">
            — {quote.author}
          </p>
        </motion.div>
      </div>
    </AppLayout>
  );
};

export default Index;