import {prepareSpeechAudio,markSpeechPlayed} from '@/lib/prepareSpeechAudio';
import { firstSpeechBoundary } from "@/lib/mathSpeech";
import {normalizeSpeechText,resolveSpeechLanguage} from "@/lib/normalizeSpeech";
import {regionalVoiceExamples} from "@/lib/regionalVoiceCommands";
import { functionError, speechMode } from "@/lib/speechPreferences";
import {
  beginVoiceRecording,getRecordingState,
  pauseRecording,resumeRecording,finishRecording,
  cancelVoiceRecording,type RecordingState
} from "@/lib/elevenLabsSTT";
import { useState, useRef, useCallback, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Mic, Volume2, Loader2, MicOff, HelpCircle, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { playSound, beginSpeech, endSpeech, interruptSpeech } from "@/lib/soundEffects";
import { useToast } from "@/hooks/use-toast";

const VOICE_COMMANDS = [
  { command: "Start focus", description: "Open Focus Mode" },
  { command: "Add task [name]", description: "Create a new task" },
  { command: "Generate notes about [topic]", description: "AI study notes" },
  { command: "Generate flashcards about [topic]", description: "AI flashcards" },
  { command: "Open routines", description: "View your tasks" },
  { command: "Focus history", description: "View focus analytics" },
  { command: "Open settings", description: "Go to settings" },
];

interface VoiceButtonProps {
  onTranscript?: (text: string) => void;
  onStateChange?: (state: VoiceState) => void;
  size?: "sm" | "md" | "lg";
  className?: string;
  language?: string;
}

export type VoiceState = "idle" | "starting" | "listening" | "processing" | "speaking";

// Current audio element for stopping playback
let currentAudio: HTMLAudioElement | null = null;
export type SpeechPlaybackState = "idle" | "preparing" | "playing" | "paused";
let playbackState: SpeechPlaybackState = "idle";
const setPlaybackState = (state: SpeechPlaybackState) => {
  playbackState = state;
  window.dispatchEvent(new CustomEvent("achara:speech-state", { detail: { state } }));
};
export const getSpeechPlaybackState = () => playbackState;
export const pauseSpeaking = () => {
  if(deviceSpeechActive){
    window.speechSynthesis.pause();
    setPlaybackState("paused");
    return;
  }
  if (currentAudio && !currentAudio.paused) { currentAudio.pause(); setPlaybackState("paused"); }
};
export const resumeSpeaking = async () => {
  if(deviceSpeechActive){
    window.speechSynthesis.resume();
    setPlaybackState("playing");
    return;
  }
  if (currentAudio && currentAudio.paused && playbackState === "paused") {
    try { await currentAudio.play(); setPlaybackState("playing"); }
    catch { stopSpeaking(); throw new Error("Could not resume audio playback"); }
  }
};
let settleCurrentAudio: (() => void) | null = null;

// Cancellation flag shared by all speech helpers
let speechCancelled = false;
let speechGeneration = 0;
let longSpeechSerial = 0;

const speechCache = new Map<string, Blob>();
let cacheOwner = "";
const CACHE_BYTES = 8 * 1024 * 1024;

function rememberAudio(key:string, audio:Blob) {
  if(audio.size > CACHE_BYTES) return;
  speechCache.delete(key);
  speechCache.set(key,audio);

  let size=Array.from(speechCache.values())
    .reduce((sum,item)=>sum+item.size,0);

  while(size>CACHE_BYTES || speechCache.size>12){
    const first=speechCache.keys().next().value;
    if(first===undefined)break;
    size-=speechCache.get(first)?.size||0;
    speechCache.delete(first);
  }
}

let deviceSpeechActive=false;
let settleDeviceSpeech:(()=>void)|null=null;

async function speakOnDevice(text:string,language:string) {
  if(!("speechSynthesis" in window)){
    throw new Error("Device speech is unavailable");
  }

  const code=language==="hinglish"?"hi":language;

  const voice=window.speechSynthesis.getVoices().find(v=>
    v.localService &&
    v.lang.toLowerCase().split("-")[0]===code
  );

  if(!voice){
    throw new Error("No installed device voice for "+code);
  }

  await new Promise<void>((resolve,reject)=>{
    const utterance=new SpeechSynthesisUtterance(text);
    utterance.voice=voice;
    utterance.lang=voice.lang;
    const v=Number(localStorage.getItem("achara-voice-volume")||100);utterance.volume=Number.isFinite(v)?Math.max(0,Math.min(1,v/100)):1;
    utterance.rate=Math.max(.7,Math.min(1.2,
      Number(localStorage.getItem("achara-voice-speed"))||1));

    let settled=false;
    let timeout:ReturnType<typeof setTimeout>;

    const finish=(error?:Error)=>{
      if(settled)return;
      settled=true;
      clearTimeout(timeout);
      deviceSpeechActive=false;
      settleDeviceSpeech=null;
      if(error)reject(error);
      else resolve();
    };

    settleDeviceSpeech=()=>finish();
    deviceSpeechActive=true;

    utterance.onstart=()=>{
      clearTimeout(timeout);
      setPlaybackState("playing");
    };

    utterance.onend=()=>finish();
    utterance.onerror=()=>{
      finish(new Error("Device narration failed"));
    };

    timeout=setTimeout(()=>{
      finish(new Error("Device voice did not start"));
      window.speechSynthesis.cancel();
    },10000);

    window.speechSynthesis.speak(utterance);
  });
}


// Play a blob URL to completion
const playAudioUrl = (audioUrl: string): Promise<void> =>
  new Promise((resolve, reject) => {
    if (currentAudio) {
      currentAudio.pause();
      settleCurrentAudio?.();
      currentAudio = null;
    }
    const audio = new Audio(audioUrl);
    audio.preload="auto";
    const volume=Number(localStorage.getItem("achara-voice-volume")||100);
    audio.volume=Number.isFinite(volume)?Math.max(0,Math.min(1,volume/100)):1;
    audio.playbackRate = 1; // Sarvam has already applied the selected pace.
    audio.preservesPitch = true;
    currentAudio = audio;
    let settled = false;
    let startupTimer:number|undefined;
    const cleanup = (failure?:unknown) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(startupTimer);
      audio.oncanplaythrough=null;
      URL.revokeObjectURL(audioUrl);
      if (currentAudio === audio) { currentAudio = null; settleCurrentAudio = null; }
      if (playbackState !== "idle") setPlaybackState("idle");
      if(failure instanceof Error)reject(failure);else resolve();
    };
    settleCurrentAudio = cleanup;
    audio.onended = () => {markSpeechPlayed();cleanup();};
    audio.onerror = () => cleanup(new Error("Audio decoding failed"));
    let started=false;
    const start=()=>{if(started||settled||currentAudio!==audio)return;started=true;window.clearTimeout(startupTimer);audio.currentTime=0;void audio.play().then(()=>{if(currentAudio===audio)setPlaybackState("playing");}).catch(()=>cleanup(new Error("Audio could not play. Tap Listen again.")));};
    audio.oncanplaythrough=start;
    startupTimer=window.setTimeout(()=>{if(audio.readyState>=2)start();else cleanup(new Error("Audio could not load. Try again."));},8000);
    if(audio.readyState>=4)start();else audio.load();
  });

// Single speech engine for the selected language and voice gender. No silent voice switching.
export const speak = async (text:string,lang:string='',preserveLongSession=false,alreadyNormalized=false):Promise<void> => {

  if(speechMode()==="off")return;
  // Cancel any previous playback before starting a new utterance.
  stopSpeaking(preserveLongSession);
  speechCancelled=false;
  const generation=++speechGeneration;
  setPlaybackState("preparing");
  const speechId=beginSpeech();
  try {
    const {supabase}=await import('@/integrations/supabase/client');
    const {data:{session}}=await supabase.auth.getSession();
    if(!session)throw new Error('Sign in to use speech');
    const language=resolveSpeechLanguage(lang);
    if(!alreadyNormalized)text=normalizeSpeechText(text,language);
    if(!text.trim())return;
    const gender=localStorage.getItem('achara-voice-gender')==='female'?'female':'male';
    const speed=Math.max(.7,Math.min(1.2,Number(localStorage.getItem('achara-voice-speed'))||1));
    const provider="auto";

    const owner=session.user.id;

    if(cacheOwner!==owner){
      speechCache.clear();
      cacheOwner=owner;
    }

    const spokenText=text.slice(0,2000);

    const cacheKey=JSON.stringify([
      provider,language,gender,speed,spokenText
    ]);

    let audio=speechCache.get(cacheKey);

    if(!audio){
      const {data,error}=await supabase.functions.invoke(
        "achara-tts",{
          body:{
            text:spokenText,language,gender,speed,provider
          }
        }
      );

      if(speechCancelled||generation!==speechGeneration)return;

      if(error||!data?.audioContent){
        if(provider==="auto"&&
          localStorage.getItem("achara-device-voice")==="true"){
          await speakOnDevice(spokenText,language);
          return;
        }

        throw new Error(data?.error||
          await functionError(error,"Speech service unavailable"));
      }

      const binary=atob(data.audioContent as string);
      const bytes=Uint8Array.from(binary,c=>c.charCodeAt(0));
      audio=new Blob([bytes],{type:"audio/mpeg"});

      rememberAudio(cacheKey,audio);

      console.info("Achara voice provider:",data.provider);
    }

    if(speechCancelled||generation!==speechGeneration)return;

    const prepared=await prepareSpeechAudio(audio);
    if(speechCancelled||generation!==speechGeneration)return;
    await playAudioUrl(URL.createObjectURL(prepared));
  } finally {endSpeech(speechId); if (generation === speechGeneration && !currentAudio) setPlaybackState("idle");}
};

// Educational speech with enriched vocabulary
export const speakEducational = async (text: string, lang: string = ""): Promise<void> => {
  return speak(text, lang);
};

// Split long text into short speakable chunks at sentence boundaries
const chunkForSpeech = (text: string, maxChars = 240): string[] => {
  const sentences = text.split(/(?<=[.!?।॥])\s+(?=\S)/).map((part,i)=>i===0?part:" "+part);
  const chunks: string[] = [];
  let current = "";
  for (const sentence of sentences) {
    if (sentence.length > maxChars) {
      if (current.trim()) { chunks.push(current.trim()); current = ""; }
      let remaining=sentence.trim();

      while(remaining.length>maxChars){
        let end=remaining.lastIndexOf(" ",maxChars);

        if(end<1)end=maxChars;

        chunks.push(remaining.slice(0,end).trim());
        remaining=remaining.slice(end).trim();
      }

      if(remaining)chunks.push(remaining);
      continue;
    }
    if (current.length + sentence.length > maxChars) { chunks.push(current.trim()); current = ""; }
    current += sentence;
  }
  if (current.trim()) chunks.push(current.trim());
  return chunks.filter(Boolean);
};

/**
 * Read a long passage aloud, starting playback as soon as the first short chunk
 * is ready, without waiting for the rest of the answer. Stops instantly
 * when stopSpeaking() is called.
 */
// Incremental narration: first complete sentence can be sent to Sarvam while
// the rest of the AI answer is still arriving. Never split raw math markup.
export function createSpeechQueue(lang='',onError?:(e:unknown)=>void) {
  stopSpeaking();
  const serial=longSpeechSerial;
  let raw='', closed=false, first=true;
  let chain=Promise.resolve();
  const valid=()=>serial===longSpeechSerial&&speechMode()!=="off";
  const enqueue=(part:string)=>{
    const clean=normalizeSpeechText(part,resolveSpeechLanguage(lang));
    if(!clean)return;
    const chunks=chunkForSpeech(clean,first?220:650);first=false;
    for(const chunk of chunks){
      chain=chain.then(async()=>{if(valid())await speak(chunk,lang,true,true);}).catch(e=>{if(valid()){closed=true;stopSpeaking();onError?.(e);}});
    }
  };
  return {
    push(delta:string){if(closed||!valid())return;raw+=delta;let end=firstSpeechBoundary(raw);while(end){enqueue(raw.slice(0,end));raw=raw.slice(end);end=firstSpeechBoundary(raw);}},
    finish(){if(!closed&&valid()){closed=true;enqueue(raw);raw='';}return chain;},
    cancel(){closed=true;raw='';if(valid())stopSpeaking();}
  };
}
export const speakLongText = async(text:string,lang='',onStart?:()=>void):Promise<void>=>{
  if(speechMode()==="off")return;
  onStart?.();
  let error:unknown;
  const queue=createSpeechQueue(lang,e=>{error=e;});
  queue.push(text);await queue.finish();
  if(error)throw error;
};

export const stopSpeaking = (preserveLongSession=false) => {
  speechCancelled = true;
  ++speechGeneration;
  if (!preserveLongSession) ++longSpeechSerial;
  interruptSpeech();
  setPlaybackState("idle");
  if (currentAudio) {
    currentAudio.pause();
    currentAudio.currentTime = 0;
    settleCurrentAudio?.();
    currentAudio = null;
  }
  settleDeviceSpeech?.();
  if ("speechSynthesis" in window) {
    window.speechSynthesis.cancel();
  }
};



export function VoiceSessionControls(){
  const [recording,setRecording]=useState<RecordingState>(
    getRecordingState
  );

  const [speech,setSpeech]=useState<SpeechPlaybackState>(
    getSpeechPlaybackState
  );

  useEffect(()=>{
    const onRecording=(event:Event)=>
      setRecording((event as CustomEvent<RecordingState>).detail);

    const onSpeech=(event:Event)=>
      setSpeech((event as CustomEvent<{
        state:SpeechPlaybackState
      }>).detail.state);

    window.addEventListener(
      "achara:recording-state",onRecording
    );
    window.addEventListener(
      "achara:speech-state",onSpeech
    );

    return ()=>{
      window.removeEventListener(
        "achara:recording-state",onRecording
      );
      window.removeEventListener(
        "achara:speech-state",onSpeech
      );
    };
  },[]);

  if(recording==="idle"&&speech==="idle")return null;

  const button="border rounded-lg px-3 py-2 text-xs";

  return <div className="flex flex-wrap items-center justify-center gap-2 p-2"
    aria-label="Voice session controls">

    {(recording==="recording"||recording==="paused")&&<>
      <span className="text-xs">
        {recording==="paused"?"Microphone paused":"Listening"}
      </span>

      <button type="button" className={button}
        onClick={()=>recording==="paused"
          ?resumeRecording():pauseRecording()}>
        {recording==="paused"?"Resume":"Pause"}
      </button>

      <button type="button" className={button}
        onClick={finishRecording}>
        Finish &amp; send
      </button>

      <button type="button" className={button}
        onClick={cancelVoiceRecording}>Cancel</button>
    </>}

    {recording==="starting"&&
      <span className="text-xs">
        Starting microphone…
      </span>}

    {recording==="processing"&&
      <span className="text-xs">Transcribing...</span>}

    {speech!=="idle"&&<>
      <span className="text-xs">
        {speech==="preparing"?"Preparing speech":
          speech==="paused"?"Speech paused":"Speaking"}
      </span>

      {(speech==="playing"||speech==="paused")&&
        <button type="button" className={button}
          onClick={()=>{
            if(speech==="paused"){
              void resumeSpeaking().catch(console.error);
            }else pauseSpeaking();
          }}>
          {speech==="paused"?"Resume":"Pause"}
        </button>}

      <button type="button" className={button}
        onClick={()=>stopSpeaking()}>Stop</button>
    </>}
  </div>
}

const VoiceButton = ({ 
  onTranscript, 
  onStateChange,
  size = "lg",
  className,
  language = "en"
}: VoiceButtonProps) => {
  const [state, setState] = useState<VoiceState>("idle");
  const [transcript, setTranscript] = useState("");
  const [isSupported, setIsSupported] = useState(true);
  const stopRecordingRef = useRef<(() => void) | null>(null);
  const { toast } = useToast();

  const sizeClasses = {
    sm: "w-12 h-12",
    md: "w-16 h-16",
    lg: "w-24 h-24",
  };

  const iconSizes = {
    sm: "w-5 h-5",
    md: "w-7 h-7",
    lg: "w-10 h-10",
  };

  useEffect(() => {
    setIsSupported(Boolean(navigator.mediaDevices?.getUserMedia && typeof MediaRecorder !== "undefined"));
    return () => { stopRecordingRef.current?.(); };
  }, []);

  const updateState = useCallback((newState: VoiceState) => {
    setState(newState);
    onStateChange?.(newState);
  }, [onStateChange]);

  const startListening = useCallback(async () => {
    if (stopRecordingRef.current) return;
    try {
      stopSpeaking();
      updateState("starting");
      stopRecordingRef.current = await beginVoiceRecording(
        text => { onTranscript?.(text); },
        message => toast({ title: "Voice recognition failed", description: message, variant: "destructive" }),
        () => { stopRecordingRef.current = null; updateState("idle"); },
        () => updateState("processing"),
        () => updateState("listening"),
      );
    } catch (err) {
      updateState("idle");
      toast({ title: "Microphone unavailable", description: err instanceof Error ? err.message : "Please allow microphone access", variant: "destructive" });
    }
  }, [onTranscript, toast, updateState]);

  const stopListening = useCallback(() => {
    stopRecordingRef.current?.();
  }, []);

  const toggleListening = () => {
    if (state === "listening") {

      stopListening();
    } else if (state === "idle") {

      startListening();
    }
  };

  const getIcon = () => {
    if (!isSupported) return <MicOff className={cn(iconSizes[size], "text-primary-foreground opacity-50")} />;
    switch (state) {
      case "listening": return <Mic className={cn(iconSizes[size], "text-primary-foreground")} />;
      case "starting":
      case "processing": return <Loader2 className={cn(iconSizes[size], "text-primary-foreground animate-spin")} />;
      case "speaking": return <Volume2 className={cn(iconSizes[size], "text-primary-foreground")} />;
      default: return <Mic className={cn(iconSizes[size], "text-primary-foreground")} />;
    }
  };

  const [showHelp, setShowHelp] = useState(false);
  const longPressTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handlePointerDown = () => {
    longPressTimer.current = setTimeout(() => {
      setShowHelp(true);
    }, 600);
  };

  const handlePointerUp = () => {
    if (longPressTimer.current) {
      clearTimeout(longPressTimer.current);
      longPressTimer.current = null;
    }
  };

  const handleClick = () => {
    if (!showHelp) toggleListening();
  };

  return (
    <div className={cn("flex flex-col items-center gap-4 relative", className)}>
      <motion.button
        type="button"
        aria-label={state==="listening"?"Finish recording":"Start microphone"}
        onClick={handleClick}
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
        disabled={!isSupported ||
          state === "starting" ||
          state === "processing" ||
          state === "speaking"}
        className={cn(
          "relative rounded-full lotus-gradient shadow-glow flex items-center justify-center transition-all duration-300",
          sizeClasses[size],
          state === "listening" && "ring-4 ring-primary/30",
          (!isSupported || state === "processing") && "opacity-70 cursor-not-allowed"
        )}
        whileTap={{ scale: isSupported ? 0.95 : 1 }}
        whileHover={{ scale: isSupported ? 1.05 : 1 }}
      >
        <AnimatePresence>
          {state === "listening" && (
            <>
              <motion.div
                className="absolute inset-0 rounded-full lotus-gradient"
                initial={{ scale: 1, opacity: 0.6 }}
                animate={{ scale: 1.5, opacity: 0 }}
                transition={{ duration: 1.5, repeat: Infinity }}
              />
              <motion.div
                className="absolute inset-0 rounded-full lotus-gradient"
                initial={{ scale: 1, opacity: 0.4 }}
                animate={{ scale: 2, opacity: 0 }}
                transition={{ duration: 1.5, repeat: Infinity, delay: 0.5 }}
              />
            </>
          )}
        </AnimatePresence>
        
        <motion.div
          key={state}
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.8, opacity: 0 }}
          transition={{ duration: 0.2 }}
        >
          {getIcon()}
        </motion.div>
      </motion.button>
      <VoiceSessionControls/>

      <AnimatePresence>
        {transcript && (state === "listening" || state === "processing") && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="glass-card px-6 py-3 rounded-2xl max-w-xs text-center"
          >
            <p className="text-sm text-foreground">{transcript}</p>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.p 
        className="text-sm text-muted-foreground"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
      >
        {!isSupported && "Voice not supported in this browser"}
        {isSupported && state === "idle" && "Tap to speak · Hold for commands"}
        {state === "starting" && "Starting microphone…"}
        {state === "listening" && "Listening — speak now"}
        {state === "processing" && "Processing your input..."}
        {state === "speaking" && "Speaking..."}
      </motion.p>

      {/* Voice Commands Help Overlay */}
      <AnimatePresence>
        {showHelp && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            className="absolute top-full mt-4 w-80 max-w-[90vw] glass-card rounded-2xl p-5 z-50 shadow-xl border border-border/50"
          >
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <HelpCircle className="w-4 h-4 text-primary" />
                <h4 className="font-medium text-foreground text-sm">Voice Commands</h4>
              </div>
              <motion.button
                onClick={() => setShowHelp(false)}
                className="p-1 rounded-lg hover:bg-muted transition-colors"
                whileTap={{ scale: 0.9 }}
              >
                <X className="w-4 h-4 text-muted-foreground" />
              </motion.button>
            </div>
            <div className="space-y-2.5 max-h-72 overflow-y-auto">
              {[...regionalVoiceExamples(localStorage.getItem("achara-language") || language), ...VOICE_COMMANDS].map((cmd, i) => (
                <motion.div
                  key={cmd.command}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.04 }}
                  className="flex items-start gap-3"
                >
                  <span className="text-xs font-mono bg-primary/10 text-primary px-2 py-1 rounded-lg whitespace-normal break-words min-w-0">
                    "{cmd.command}"
                  </span>
                  <span className="text-xs text-muted-foreground pt-0.5">{cmd.description}</span>
                </motion.div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default VoiceButton;
