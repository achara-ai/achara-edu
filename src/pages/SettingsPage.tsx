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
import { getLanguageLocale, INDIAN_LANGUAGES } from "@/lib/indianLanguages";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import SEO from "@/components/SEO";
import { Slider } from "@/components/ui/slider";

const SettingsPage = () => {
  const [darkMode, setDarkMode] = useState(false);
  const [language,setLanguage]=useState(localStorage.getItem("achara-language")||"en");
  const [backgroundMotion, setBackgroundMotion]=useState(localStorage.getItem("achara-background-motion")!=="false");
  const [voiceVolume,setVoiceVolume]=useState(Number(localStorage.getItem("achara-voice-volume")||100));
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
    try {
      await speak(INDIAN_LANGUAGES.find(l => l.code === lang)?.greeting || INDIAN_LANGUAGES[0].greeting, getLanguageLocale(lang));
    } catch (err) {
      toast({ title: "Voice unavailable", description: "The selected voice could not be played. Try again.", variant: "destructive" });
    } finally { setVoicePreviewing(false); }
  };

  const handleNotificationsToggle = async(enabled:boolean)=>{
    try{
      if(enabled) await enablePushNotifications();else await disablePushNotifications();
      setNotificationsEnabled(enabled);localStorage.setItem('achara-notifications',String(enabled));
      toast({title:enabled?'Push reminders subscribed':'Push reminders disabled',description:enabled?'Reminders enabled where available.':'Reminders disabled on this device.'});
    }catch(e){toast({title:'Could not configure notifications',description:'Notifications could not be enabled. Check your permissions and try again.',variant:'destructive'});}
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

  const row="flex items-center justify-between gap-3 py-2";
  const group="rounded-2xl border bg-card px-4 py-2 space-y-2";
  const field="w-full rounded-lg border bg-background p-2.5 text-sm";
  return <AppLayout><SEO title="Settings | Āchāra" description="Customize your experience." path="/settings"/><div className="achara-settings max-w-3xl mx-auto px-4 sm:px-6 py-6 space-y-4"><header><h1 className="font-serif text-3xl">Settings</h1><p className="text-sm text-muted-foreground">Customize your experience. Changes save automatically.</p></header>
  <section className="space-y-2"><h2 className="text-sm font-medium text-muted-foreground">Appearance</h2><div className={group}><div className={row}><label htmlFor="setting-dark">Dark mode</label><Switch id="setting-dark" checked={darkMode} onCheckedChange={handleDarkModeToggle}/></div><div className={row}><label htmlFor="setting-motion">Background animations</label><Switch id="setting-motion" checked={backgroundMotion} onCheckedChange={v=>{setBackgroundMotion(v);localStorage.setItem('achara-background-motion',String(v));window.dispatchEvent(new Event('achara:preferences'))}}/></div></div></section>
  <section className="space-y-2"><h2 className="text-sm font-medium text-muted-foreground">Sound & Voice</h2><div className={group}><div className={row}><label htmlFor="setting-sound">Sound effects</label><Switch id="setting-sound" checked={soundEnabled} onCheckedChange={handleSoundToggle}/></div>{soundEnabled&&<label className="block text-sm py-2">Sound volume · {effectsVolume}%<Slider className="mt-3" min={0} max={100} step={5} value={[effectsVolume]} onValueChange={([v])=>{setEffectsVolume(v);localStorage.setItem('achara-sfx-volume',String(v));}}/></label>}<label className="block text-sm">Automatic speech<select className={field} value={speechPreference} onChange={e=>{const v=e.target.value as SpeechMode;setSpeechPreference(v);setVoiceEnabled(v!=='off');localStorage.setItem('achara-speech-mode',v);localStorage.setItem('achara-voice',String(v!=='off'));cancelSpeech();window.dispatchEvent(new Event('achara:preferences'));}}><option value="auto">Automatically speak</option><option value="request">Speak on request</option><option value="off">Off</option></select></label>{speechPreference!=='off'&&<><label className="block text-sm py-2">Voice volume · {voiceVolume}%<Slider className="mt-3" min={0} max={100} step={5} value={[voiceVolume]} onValueChange={([v])=>{setVoiceVolume(v);localStorage.setItem('achara-voice-volume',String(v));}}/></label><div className="flex gap-2">{(['male','female'] as const).map(v=><button key={v} onClick={()=>void handleVoiceGenderChange(v)} className={'flex-1 rounded-lg border p-2 capitalize '+(voiceGender===v?'border-primary bg-primary/10':'')}>{v}</button>)}</div><label className="block text-sm py-2">Speaking speed · {voiceSpeed.toFixed(2)}×<Slider className="mt-3" min={.7} max={1.2} step={.05} value={[voiceSpeed]} onValueChange={([v])=>{cancelSpeech();setVoiceSpeed(v);localStorage.setItem('achara-voice-speed',String(v));window.dispatchEvent(new Event('achara:preferences'));}}/></label><button disabled={voicePreviewing} onClick={()=>void previewVoice()} className="border rounded-lg px-3 py-2 text-sm">{voicePreviewing?'Playing…':'Preview voice'}</button><div className={row}><label htmlFor="device-voice">Use device voice if needed</label><Switch id="device-voice" checked={deviceVoice} onCheckedChange={v=>{setDeviceVoice(v);localStorage.setItem('achara-device-voice',String(v));}}/></div></>}</div></section>
  <section className="space-y-2"><h2 className="text-sm font-medium text-muted-foreground">Language</h2><div className={group}><label className="block text-sm py-2">App and speaking language<select className={field} value={language} onChange={e=>{const v=e.target.value;cancelSpeech();setLanguage(v);localStorage.setItem('achara-language',v);document.documentElement.lang=v==='hinglish'?'hi':v;window.dispatchEvent(new CustomEvent('achara:preferences',{detail:{language:v}}))}}>{INDIAN_LANGUAGES.map(l=><option key={l.code} value={l.code}>{l.name}</option>)}</select></label></div></section>
  <section className="space-y-2"><h2 className="text-sm font-medium text-muted-foreground">Copilot</h2><div className={group}><label className="block text-sm py-2">Answer length<select className={field} value={answerStyle} onChange={e=>{setAnswerStyle(e.target.value);localStorage.setItem('achara-answer-style',e.target.value);}}><option value="short">Short</option><option value="balanced">Balanced</option><option value="detailed">Detailed</option></select></label><div className={row}><label htmlFor="history">Remember conversations</label><Switch id="history" checked={rememberChat} onCheckedChange={v=>{if(!v&&!confirm('Turn off and clear saved conversations on this device?'))return;setRememberChat(v);localStorage.setItem('achara-chat-history',String(v));if(!v&&user)localStorage.removeItem('achara-copilot-history:'+user.id);window.dispatchEvent(new Event('achara:preferences'));}}/></div>{rememberChat&&<details><summary className="text-sm cursor-pointer py-2" onClick={()=>{try{const a=JSON.parse(localStorage.getItem('achara-copilot-history:'+(user?.id||'guest'))||'[]');setAdvancedMessages(Array.isArray(a)?a.filter(m=>m&&typeof m.text==='string').slice(-35):[])}catch{setAdvancedMessages([])}}}>Conversation history</summary><div className="max-h-80 overflow-y-auto space-y-2">{advancedMessages.map((m,i)=><div key={i} className="border rounded-lg p-2 text-sm"><strong>{m.role==='user'?'You':'Copilot'}</strong><p className="whitespace-pre-wrap">{m.text}</p></div>)}{!advancedMessages.length&&<p className="text-sm text-muted-foreground">No saved conversations.</p>}</div></details>}<Link to="/profile" className={row}><span>Learning preferences</span><ChevronRight size={16}/></Link></div></section>
  <section className="space-y-2"><h2 className="text-sm font-medium text-muted-foreground">Notifications</h2><div className={group}><div className={row}><label htmlFor="setting-notifications">Study and routine reminders</label><Switch id="setting-notifications" checked={notificationsEnabled} onCheckedChange={v=>void handleNotificationsToggle(v)}/></div><button className="text-sm text-primary p-3" onClick={async()=>{try{await enablePushNotifications();setNotificationsEnabled(true);localStorage.setItem('achara-notifications','true');const reg=await navigator.serviceWorker.getRegistration('/push/');if(!reg?.active)throw Error('Push worker is not active');await reg.showNotification('ĀCHĀRA notification test',{body:'Notifications can display on this device.',icon:'/pwa-192x192.png'});toast({title:'Local notification test sent',description:'This tests device display, not server delivery.'})}catch(e){toast({title:'Notification test failed',description:e instanceof Error?e.message:'Unknown error',variant:'destructive'})}}}>Repair subscription and test notification</button>{overlaySupported()&&<div className={row}><label htmlFor="overlay-timer">Show focus timer over other apps</label><Switch id="overlay-timer" checked={floatingTimer} onCheckedChange={async v=>{if(v){await TimerOverlay.requestPermission();if(!(await TimerOverlay.checkPermission()).granted)return;}setFloatingTimer(v);localStorage.setItem('achara-android-overlay-timer',String(v));window.dispatchEvent(new Event('achara:preferences'));if(!v)void TimerOverlay.stop();}}/></div>}</div></section>
  <section className="space-y-2"><h2 className="text-sm font-medium text-muted-foreground">Privacy & Account</h2><div className={group}><Link to="/profile" className={row}>My Profile<ChevronRight size={16}/></Link><Link to="/reviews" className={row}>Help & Support<ChevronRight size={16}/></Link><Link to="/about" className={row}>About ĀCHĀRA<ChevronRight size={16}/></Link><button disabled={signingOut} onClick={()=>void handleSignOut()} className="flex items-center gap-2 text-destructive py-3 text-sm"><LogOut size={16}/>Sign out</button></div></section><p className="text-center text-xs text-muted-foreground">ĀCHĀRA · Version 1.2.0</p></div></AppLayout>;
};
export default SettingsPage;
