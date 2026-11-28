import { speechMode, type SpeechMode } from "@/lib/speechPreferences";
import { stopSpeaking as cancelSpeech } from "@/components/voice/VoiceButton";
import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Link, useNavigate } from "react-router-dom";
import AppLayout from "@/components/layout/AppLayout";
import { useAuth } from "@/contexts/AuthContext";
import { 
  Globe, 
  Moon, 
  Sun, 
  Volume2, 
  VolumeX,
  Mic,
  Bell,
  ChevronRight,
  LogOut,
  Loader2,
  UserRound,
  User,
  Info,
  SlidersHorizontal,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {enablePushNotifications, disablePushNotifications} from "@/lib/pushNotifications";
import TimerOverlay, {overlaySupported} from "@/lib/timerOverlay";
import { playSound } from "@/lib/soundEffects";
import { getLanguageLocale } from "@/lib/indianLanguages";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import SEO from "@/components/SEO";
import { Slider } from "@/components/ui/slider";

const SettingsPage = () => {
  const [darkMode, setDarkMode] = useState(false);
  const [speechPreference,setSpeechPreference]=useState<SpeechMode>(speechMode);
  const [effectsVolume,setEffectsVolume]=useState(Number(localStorage.getItem("achara-sfx-volume")||65));
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [voiceSpeed, setVoiceSpeed] = useState(1);



  const [deviceVoice,setDeviceVoice]=useState(
    localStorage.getItem("achara-device-voice")==="true"
  );
  const [voicePreviewing, setVoicePreviewing] = useState(false);
  const [answerStyle, setAnswerStyle] = useState("balanced");
  const [rememberChat, setRememberChat] = useState(true);
  const [tutorMode,setTutorMode]=useState(
    localStorage.getItem("achara-tutor-mode")||"teacher"
  );

  const [advancedHistory,setAdvancedHistory]=useState(false);
  const [advancedMessages,setAdvancedMessages]=useState<
    {role:string;text:string}[]
  >([]);

  const [voiceGender, setVoiceGender] = useState<"male" | "female">("male");
  const [notificationsEnabled, setNotificationsEnabled] = useState(false);
  const [floatingTimer,setFloatingTimer] = useState(false);
  const [floatingCopilot,setFloatingCopilot] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const { toast } = useToast();
  const { signOut, user } = useAuth();
  const navigate = useNavigate();

  // Load settings on mount
  useEffect(() => {
    const savedDark = localStorage.getItem("achara-dark-mode");
    const savedSound = localStorage.getItem("achara-sound");
    const savedVoice = localStorage.getItem("achara-voice");
    const savedVoiceGender = localStorage.getItem("achara-voice-gender");
    setVoiceSpeed(Number(localStorage.getItem("achara-voice-speed") || 1));
    setAnswerStyle(localStorage.getItem("achara-answer-style") || "balanced");
    setRememberChat(localStorage.getItem("achara-chat-history") !== "false");
    const savedNotif = localStorage.getItem("achara-notifications");
    setFloatingTimer(localStorage.getItem('achara-android-overlay-timer')==='true');
    setFloatingCopilot(localStorage.getItem('achara-android-overlay-copilot')==='true');

    // Respect system preference if no saved preference
    if (savedDark !== null) {
      setDarkMode(savedDark === "true");
    } else {
      const systemDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
      setDarkMode(systemDark);
    }
    if (savedSound !== null) setSoundEnabled(savedSound === "true");
    if (savedVoice !== null) setVoiceEnabled(savedVoice === "true");
    if (savedVoiceGender) setVoiceGender(savedVoiceGender as "male" | "female");
    if (savedNotif !== null) setNotificationsEnabled(savedNotif === "true");
  }, []);

  // Listen for system preference changes when no explicit preference is saved
  useEffect(() => {
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const handler = (e: MediaQueryListEvent) => {
      if (localStorage.getItem("achara-dark-mode") === null) {
        setDarkMode(e.matches);
        document.documentElement.classList.toggle("dark", e.matches);
      }
    };
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []);

  const handleDarkModeToggle = (enabled: boolean) => {
    setDarkMode(enabled);
    localStorage.setItem("achara-dark-mode", String(enabled));
    
    if (enabled) {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }

    toast({
      title: enabled ? "Dark Mode Enabled" : "Light Mode Enabled",
      description: "Theme preference saved.",
    });
  };

  const handleSoundToggle = (enabled: boolean) => {
    setSoundEnabled(enabled);
    localStorage.setItem("achara-sound", String(enabled));
    window.dispatchEvent(new CustomEvent("achara:preferences", { detail: { soundEnabled: enabled } }));
    if (enabled) playSound("sessionStart", true);
    toast({
      title: enabled ? "Sound Effects On" : "Sound Effects Off",
      description: enabled
        ? "You'll hear gentle chimes for focus sessions and the mic."
        : "Focus and mic sounds are muted.",
    });
  };

  const handleVoiceToggle = (enabled: boolean) => {
    setVoiceEnabled(enabled);
    localStorage.setItem("achara-voice", String(enabled));
    window.dispatchEvent(new CustomEvent("achara:preferences", { detail: { voiceEnabled: enabled } }));
  };

  const handleVoiceGenderChange = async (gender: "male" | "female") => {
    if (gender === voiceGender) return;
    cancelSpeech();
    setVoiceGender(gender);
    localStorage.setItem("achara-voice-gender", gender);
    window.dispatchEvent(new CustomEvent("achara:preferences", { detail: { voiceGender: gender } }));
    toast({ title: `Preferred ${gender} voice selected`, description: "Use Preview to check availability for your selected language." });
  };

  const previewVoice = async () => {
    if (voicePreviewing) return;
    setVoicePreviewing(true);
    const { speak, stopSpeaking } = await import("@/components/voice/VoiceButton");
    stopSpeaking();
    const lang = localStorage.getItem("achara-language") || "en";
    const previews: Record<string, string> = {
      hinglish: "Namaste! Main aapka study companion hoon. Aaj kya padhna hai?",
      en: "Hello! I am your study companion.", hi: "नमस्ते! मैं आपका अध्ययन सहायक हूँ।",
      kn: "ನಮಸ್ಕಾರ! ನಾನು ನಿಮ್ಮ ಅಧ್ಯಯನ ಸಹಾಯಕ.", ta: "வணக்கம்! நான் உங்கள் படிப்பு உதவியாளர்.",
      te: "నమస్కారం! నేను మీ చదువు సహాయకుడిని.", ml: "നമസ്കാരം! ഞാൻ നിങ്ങളുടെ പഠന സഹായി ആണ്.",
      mr: "नमस्कार! मी तुमचा अभ्यास सहाय्यक आहे.", bn: "নমস্কার! আমি আপনার পড়াশোনার সহায়ক।",
    };
    try {
      await speak(previews[lang] || previews.en, getLanguageLocale(lang));
    } catch (err) {
      toast({ title: "Voice unavailable", description: err instanceof Error ? err.message : "The selected voice could not be played.", variant: "destructive" });
    } finally { setVoicePreviewing(false); }
  };

  const handleNotificationsToggle = async(enabled:boolean)=>{
    try{
      if(enabled) await enablePushNotifications();else await disablePushNotifications();
      setNotificationsEnabled(enabled);localStorage.setItem('achara-notifications',String(enabled));
      toast({title:enabled?'Push reminders subscribed':'Push reminders disabled',description:enabled?'Backend scheduler must also be deployed for closed-app delivery.':'This device will no longer receive task pushes.'});
    }catch(e){toast({title:'Could not configure notifications',description:e instanceof Error?e.message:'Unknown error',variant:'destructive'});}
  };

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await signOut();
      navigate("/auth");
    } catch {
      toast({ title: "Sign out failed", variant: "destructive" });
    } finally {
      setSigningOut(false);
    }
  };

  const settingsGroups = [
    {
      title: "Appearance",
      items: [
        {
          icon: darkMode ? Moon : Sun,
          label: "Dark Mode",
          description: "Switch between light and dark theme",
          type: "toggle" as const,
          value: darkMode,
          onChange: handleDarkModeToggle,
        },
      ],
    },
    {
      title: "Audio & Voice",
      items: [
        {
          icon: soundEnabled ? Volume2 : VolumeX,
          label: "Sound Effects",
          description: "Gentle completion, focus, and mic cues; never mixed with speaking",
          type: "toggle" as const,
          value: soundEnabled,
          onChange: handleSoundToggle,
        },

        {
          icon: UserRound,
          label: "Voice",
          description: "Choose your preferred voice (availability varies by language)",
          type: "gender" as const,
          value: voiceGender,
          onChange: handleVoiceGenderChange,
        },
      ],
    },
    {
      title: "Notifications",
      items: [
        {
          icon: Bell,
          label: "Push Notifications",
          description: "Background task reminders (requires VAPID keys and Supabase scheduler)",
          type: "toggle" as const,
          value: notificationsEnabled,
          onChange: handleNotificationsToggle,
        },
      ],
    },
    {
      title: "Localization",
      items: [
        {
          icon: Globe,
          label: "Language",
          description: "Change app language",
          type: "link" as const,
          path: "/settings/language",
        },
      ],
    },
  ];

  return (
    <AppLayout>
      <SEO title={`Settings — Personalize Āchāra`} description={`Customize voice, language, theme, and notifications to make Āchāra feel like your own mindful study companion.`} path="/settings" />
      <div className="min-h-screen px-6 pt-8 pb-8">
        <motion.header
          className="mb-8"
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <h1 className="text-3xl font-serif font-semibold text-foreground mb-2">
            Settings
          </h1>
          <p className="text-muted-foreground">
            Customize your experience
          </p>
        </motion.header>

        <div className="space-y-8">
          {settingsGroups.map((group, groupIndex) => (
            <motion.section
              key={group.title}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: groupIndex * 0.1 }}
            >
              <h2 className="text-sm font-medium text-muted-foreground mb-4 uppercase tracking-wider">
                {group.title}
              </h2>
              <div className="space-y-3">
                {group.items.map((item, index) => {
                  const Icon = item.icon;
                  
                  if (item.type === "link") {
                    return (
                      <Link
                        key={item.label}
                        to={item.path!}
                        className={cn(
                          "glass-card rounded-2xl p-4 flex items-center gap-4",
                          "hover:shadow-lotus transition-all group"
                        )}
                      >
                        <div className="w-12 h-12 rounded-xl bg-muted flex items-center justify-center">
                          <Icon className="w-5 h-5 text-foreground" />
                        </div>
                        <div className="flex-1">
                          <h3 className="font-medium text-foreground">{item.label}</h3>
                          <p className="text-sm text-muted-foreground">{item.description}</p>
                        </div>
                        <ChevronRight className="w-5 h-5 text-muted-foreground group-hover:text-primary group-hover:translate-x-1 transition-all" />
                      </Link>
                    );
                  }

                  if (item.type === "gender") {
                    const current = item.value as "male" | "female";
                    const onChange = item.onChange as (g: "male" | "female") => void;
                    return (
                      <motion.div
                        key={item.label}
                        className="glass-card rounded-2xl p-4"
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: groupIndex * 0.1 + index * 0.05 }}
                      >
                        <div className="flex items-center gap-4 mb-3">
                          <div className="w-12 h-12 rounded-xl bg-muted flex items-center justify-center">
                            <Icon className="w-5 h-5 text-foreground" />
                          </div>
                          <div className="flex-1">
                            <h3 className="font-medium text-foreground">{item.label}</h3>
                            <p className="text-sm text-muted-foreground">{item.description}</p>
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-muted/50">
                          <button
                            onClick={() => onChange("male")}
                            className={cn(
                              "flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg text-sm font-medium transition-all",
                              current === "male"
                                ? "bg-background text-foreground shadow-sm"
                                : "text-muted-foreground hover:text-foreground"
                            )}
                          >
                            <User className="w-4 h-4" />
                            Male
                          </button>
                          <button
                            onClick={() => onChange("female")}
                            className={cn(
                              "flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg text-sm font-medium transition-all",
                              current === "female"
                                ? "bg-background text-foreground shadow-sm"
                                : "text-muted-foreground hover:text-foreground"
                            )}
                          >
                            <UserRound className="w-4 h-4" />
                            Female
                          </button>
                        </div>
                      </motion.div>
                    );
                  }

                  return (
                    <motion.div
                      key={item.label}
                      className="glass-card rounded-2xl p-4 flex items-center gap-4"
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: groupIndex * 0.1 + index * 0.05 }}
                    >
                      <div className="w-12 h-12 rounded-xl bg-muted flex items-center justify-center">
                        <Icon className="w-5 h-5 text-foreground" />
                      </div>
                      <div className="flex-1">
                        <h3 className="font-medium text-foreground">{item.label}</h3>
                        <p className="text-sm text-muted-foreground">{item.description}</p>
                      </div>
                      <Switch
                        checked={item.value as boolean}
                        onCheckedChange={item.onChange as (v: boolean) => void}
                      />
                    </motion.div>
                  );
                })}
              </div>
            </motion.section>
          ))}
        </div>

        <motion.section className="mt-8 space-y-4" initial={{opacity: 0}} animate={{opacity: 1}}>
          <h2 className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Copilot & Voice Preferences</h2>
          <div className="glass-card rounded-2xl p-5 space-y-4">
            
<div className="space-y-3 border-b pb-4">
  <p className="text-sm font-medium">Adaptive voice engine</p>
  <p className="text-xs text-muted-foreground">
    Speech services are selected automatically.
    Narration may use ElevenLabs or Sarvam.
    Microphone recordings use one configured provider per request.
  </p>
  <div className="flex items-center justify-between gap-3">
    <div>
      <p className="text-sm">Device speech fallback</p>
      <p className="text-xs text-muted-foreground">
        Use an installed local voice if cloud narration fails.
      </p>
    </div>
    <Switch checked={deviceVoice}
      onCheckedChange={enabled=>{
        setDeviceVoice(enabled);
        localStorage.setItem(
          "achara-device-voice",String(enabled));
      }}/>
  </div>
</div>
<label className="block text-sm">AI speech behaviour<select className="w-full bg-background border rounded-lg p-2 mt-2" value={speechPreference} onChange={e=>{const v=e.target.value as SpeechMode;setSpeechPreference(v);setVoiceEnabled(v!=="off");localStorage.setItem("achara-speech-mode",v);localStorage.setItem("achara-voice",String(v!=="off"));cancelSpeech();window.dispatchEvent(new Event("achara:preferences"));}}><option value="auto">Automatically speak</option><option value="request">Speak on request</option><option value="off">Disable speech</option></select></label>
            <label className="block text-sm">Sound effects volume — {effectsVolume}%<Slider min={0} max={100} step={5} value={[effectsVolume]} onValueChange={([v])=>{setEffectsVolume(v);localStorage.setItem("achara-sfx-volume",String(v));}} /></label>
            <div className="flex items-center gap-3"><SlidersHorizontal className="w-5 h-5" /><div><h3 className="font-medium">Speaking speed</h3><p className="text-sm text-muted-foreground">{voiceSpeed.toFixed(2)}× — applies to app speech</p></div></div>
            <Slider min={0.7} max={1.2} step={0.05} value={[voiceSpeed]} onValueChange={([value]) => {cancelSpeech();setVoiceSpeed(value);localStorage.setItem("achara-voice-speed",String(value));window.dispatchEvent(new Event("achara:preferences"));}} />
            <div className="flex justify-between text-xs text-muted-foreground"><span>Slower</span><span>Normal</span><span>Faster</span></div>
            <button type="button" disabled={voicePreviewing||speechPreference==="off"} onClick={() => void previewVoice()} className="rounded-lg border px-3 py-2 text-sm hover:bg-muted disabled:opacity-50">{voicePreviewing ? "Preparing / playing preview…" : "Preview selected voice"}</button>
            <p className="text-xs text-muted-foreground">Voice choices are male/female preferences. The selected speech provider generates narration. Device fallback uses available installed voices. Voice pronunciation varies by language and is not guaranteed; Speech providers are managed automatically.</p>
          </div>
          <div className="glass-card rounded-2xl p-5 space-y-3">
            <label htmlFor="achara-answer-style" className="font-medium">Default AI answer length</label>
            <select id="achara-answer-style" className="w-full rounded-lg bg-background border p-3" value={answerStyle} onChange={(event) => {setAnswerStyle(event.target.value);localStorage.setItem("achara-answer-style",event.target.value);}}>
              <option value="short">Short — quick answers</option><option value="balanced">Balanced — clear by default</option><option value="detailed">Detailed — explanations and examples</option>
            </select>
            <p className="text-xs text-muted-foreground">Explicit instructions such as “short” or “elaborate” override this preference when supported by the AI tool.</p>
          </div>
          <div className="glass-card rounded-2xl p-5 flex items-center justify-between gap-3"><div><h3 className="font-medium">Remember Copilot conversations</h3><p className="text-sm text-muted-foreground">Save Copilot conversations on this device. Turning this off clears saved Copilot history.</p></div><Switch checked={rememberChat} onCheckedChange={(enabled) => {setRememberChat(enabled);localStorage.setItem("achara-chat-history",String(enabled));
    if(!enabled&&user)localStorage.removeItem("achara-copilot-history:"+user.id);
    window.dispatchEvent(new Event("achara:preferences"));}} /></div>
        
<div className="glass-card rounded-2xl p-5 space-y-3">
  <h3 className="font-medium">Learning mode</h3>
  <select
    className="w-full rounded-xl border bg-background p-3"
    value={tutorMode}
    onChange={e=>{
      setTutorMode(e.target.value);
      localStorage.setItem(
        "achara-tutor-mode",e.target.value);
    }}>
    <option value="teacher">Personal teacher</option>
    <option value="revision">Revision companion</option>
    <option value="quiz">Quiz mode</option>
    <option value="exam">Exam preparation</option>
    <option value="assistant">Personal assistant</option>
  </select>
</div>

<div className="glass-card rounded-2xl p-5 space-y-3">
  <h3 className="font-medium">Shared Copilot history</h3>
  <p className="text-xs text-muted-foreground">
    Homepage voice and Copilot use the same saved history.
  </p>
  <button
    disabled={!rememberChat}
    className="border rounded-xl p-3 disabled:opacity-40"
    onClick={()=>{
      if(advancedHistory){
        setAdvancedHistory(false);
        return;
      }
      try{
        const data=JSON.parse(localStorage.getItem(
          "achara-copilot-history:"+(user?.id||"guest")
        )||"[]");

        setAdvancedMessages(Array.isArray(data)
          ?data.filter(m=>m&&typeof m.text==="string"&&
            ["user","assistant"].includes(m.role)).slice(-35)
          :[]);
      }catch{setAdvancedMessages([]);}
      setAdvancedHistory(true);
    }}>
    {advancedHistory?"Close history":"View conversation history"}
  </button>

  {rememberChat&&advancedHistory&&
    <div className="max-h-96 overflow-y-auto space-y-3">
      {advancedMessages.length===0&&<p>No saved history.</p>}
      {advancedMessages.map((m,i)=>
        <article key={i} className="border rounded-xl p-3">
          <strong className="text-xs">
            {m.role==="user"?"You":"Copilot"}
          </strong>
          <p className="text-sm whitespace-pre-wrap">{m.text}</p>
        </article>
      )}
    </div>}
</div>
</motion.section>
        <section className="glass-card rounded-2xl p-5 space-y-4 mt-7">
          <h2 className="font-medium">Background and floating controls</h2>
          <p className="text-xs text-muted-foreground">Android only: overlay permission is optional. Browser and iOS do not support system-wide chat/timer overlays.</p>
          <div className="flex items-center justify-between gap-3"><label htmlFor="overlay-timer">Display focus timer over other apps</label>
          <Switch id="overlay-timer" checked={floatingTimer} onCheckedChange={async enabled=>{
            if(enabled && !overlaySupported()){toast({title:'Android app required'});return;}
            if(enabled){await TimerOverlay.requestPermission();const permission=await TimerOverlay.checkPermission();if(!permission.granted){toast({title:'Enable overlay permission in Android Settings'});return;}}
            setFloatingTimer(enabled);localStorage.setItem('achara-android-overlay-timer',String(enabled));window.dispatchEvent(new Event("achara:preferences"));if(!enabled)void TimerOverlay.stop();
          }}/></div>
          <div className="flex items-center justify-between gap-3"><div><p className="text-sm">Floating Copilot outside ĀCHĀRA</p><p className="text-xs text-muted-foreground">Coming after native overlay security review; never reads other apps automatically.</p></div><Switch checked={floatingCopilot} disabled aria-label="Outside-app Copilot unavailable" /></div>
          <p className="text-xs text-muted-foreground">For browser reminders while the page is closed, push subscription and server scheduler must be configured. Permission alone is not sufficient.</p>
        </section>
        {/* Account Section */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
        >
          <h2 className="text-sm font-medium text-muted-foreground mb-4 uppercase tracking-wider">
            Account
          </h2>
          {user && (
            <p className="text-xs text-muted-foreground mb-3 truncate">
              Signed in as {user.email}
            </p>
          )}
          <motion.button
            onClick={handleSignOut}
            disabled={signingOut}
            className="w-full glass-card rounded-2xl p-4 flex items-center gap-4 hover:shadow-lotus transition-all group"
            whileTap={{ scale: 0.98 }}
          >
            <div className="w-12 h-12 rounded-xl bg-destructive/10 flex items-center justify-center">
              {signingOut ? (
                <Loader2 className="w-5 h-5 text-destructive animate-spin" />
              ) : (
                <LogOut className="w-5 h-5 text-destructive" />
              )}
            </div>
            <div className="flex-1 text-left">
              <h3 className="font-medium text-destructive">Sign Out</h3>
              <p className="text-sm text-muted-foreground">Log out of your account</p>
            </div>
          </motion.button>
        </motion.section>
      

</div>
    </AppLayout>
  );
};

export default SettingsPage;
