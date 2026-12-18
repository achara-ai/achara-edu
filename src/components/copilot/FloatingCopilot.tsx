import {learningContext} from '@/lib/assessmentHistory';
import { streamCopilot } from "@/lib/copilotStream";
import VisualSearch from "@/components/visuals/VisualSearch";
import {suggestedTopic} from "@/components/visuals/topics";
import CopilotMessageText from "./CopilotMessageText";
import {parseMusicCommand} from "@/lib/musicCommands";
import {resolveRegionalCommand,regionalCommandFeedback} from "@/lib/regionalVoiceCommands";
import {biologyNames,physicsNames} from "@/components/study/labModels";
import {computerNames} from "@/components/study/labComputer";
import LibraryScope from "./LibraryScope";
import {getLibraryEvidence} from "@/lib/personalLibrary";
import {VoiceSessionControls} from "@/components/voice/VoiceButton";
import { beginVoiceRecording, getRecordingState } from "@/lib/elevenLabsSTT";
import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Camera, Bot, Mic, MicOff, Send, X, Maximize2, Minimize2, Trash2, Loader2 } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useFocusTimer } from "@/contexts/FocusTimerContext";
import { useStudyAudio } from "@/contexts/StudyAudioContext";
import { supabase } from "@/integrations/supabase/client";
import { speak, speakLongText, stopSpeaking, createSpeechQueue } from "@/components/voice/VoiceButton";
import { getLanguageLocale } from "@/lib/indianLanguages";
import { parseRoutineCommand, routinePayloads } from "@/lib/copilotActions";
import ReactiveMascot from "./ReactiveMascot";
import { shouldSpeak } from "@/lib/speechPreferences";
import { toast } from "sonner";
import { playSound } from "@/lib/soundEffects";

type Message = {role:"user"|"assistant";text:string;visualTopic?:string};
const fallback={x:16,y:120};
const getPageContext = (path:string):string => {
  if (!path.startsWith("/study")) return `Current section: ${path}. No study notes are currently in view.`;
  try {
    const value=JSON.parse(sessionStorage.getItem("achara-study-session")||"null");
    if (!value) return "Study page is open, but no generated study notes are available.";
    return `Topic: ${String(value.topic||"").slice(0,250)}\nNotes: ${String(value.generatedContent||"").slice(0,6500)}`;
  } catch{return "Study page is open, but its study content is unavailable.";}
};

const MessageText = CopilotMessageText;

export default function FloatingCopilot(){
  const {user}=useAuth();
  const path=useLocation();
  const navigate=useNavigate();
  const timer=useFocusTimer();
  const audio=useStudyAudio();
  const [open,setOpen]=useState(false);
  const chatScroll=useRef<HTMLDivElement|null>(null);
  const [large,setLarge]=useState(false);
  const [voiceMode,setVoiceMode]=useState(false);
  const [listening,setListening]=useState(false);
  const [draft,setDraft]=useState("");
  const [attachment,Attach]=useState<{src:string;mime:string}|null>(null);const fileInput=useRef<HTMLInputElement>(null);
  const [busy,setBusy]=useState(false);
  const requestLock=useRef(false);
  const pendingRequest=useRef<AbortController|null>(null);
  const [streamPreview,setStreamPreview]=useState("");
  const [feedback,setFeedback]=useState("");
  const [teaching,setTeaching]=useState(false);
  const feedbackTimer=useRef<ReturnType<typeof setTimeout>>();
  const [messages,setMessages]=useState<Message[]>([]);
  const [loadedKey,setLoadedKey]=useState<string|null>(null);
  const [pos,setPos]=useState(fallback);
  const drag=useRef<{dx:number;dy:number;moved:boolean}|null>(null);
  const stopRecording=useRef<(() => void)|null>(null);
  
useEffect(()=>{
  if(!open)return;

  const frame=requestAnimationFrame(()=>{
    const element=chatScroll.current;
    if(element)element.scrollTop=element.scrollHeight;
  });

  return ()=>cancelAnimationFrame(frame);

},[open,messages,busy,large]);

  const storeKey=`achara-copilot-history:${user?.id||"guest"}`;
  useEffect(()=>{try {setMessages((localStorage.getItem("achara-chat-history")==="false"?[]:JSON.parse(localStorage.getItem(storeKey)||"[]").slice(-35)));}catch{setMessages([]);}setLoadedKey(storeKey);},[storeKey]);
  useEffect(()=>{if(loadedKey===storeKey&&localStorage.getItem("achara-chat-history")!=="false")try{localStorage.setItem(storeKey,JSON.stringify(messages.slice(-35)));}catch{/* quota or privacy mode */}},[messages,storeKey,loadedKey]);
  useEffect(()=>()=>{pendingRequest.current?.abort();stopRecording.current?.();stopSpeaking();},[]);
  const respond=(text:string,spoken:boolean,alreadyNarrated=false,visualTopic?:string)=>{setMessages(m=>[...m,{role:"assistant",text,visualTopic}]);window.dispatchEvent(new CustomEvent("achara:copilot-response",{detail:{text}}));const failed=/^(could not|couldn't|failed|unauthorized|error:|copilot backend)/i.test(text);setFeedback(failed?'error':'success');clearTimeout(feedbackTimer.current);feedbackTimer.current=setTimeout(()=>setFeedback(''),2500);if(!alreadyNarrated&&shouldSpeak(spoken)&&!failed)void speakLongText(text,getLanguageLocale(localStorage.getItem("achara-language")||"en")).catch(e=>toast.error(String(e)));};
  async function solveAttached(){if(!attachment||requestLock.current)return;requestLock.current=true;setBusy(true);stopSpeaking();const selected=attachment;Attach(null);setMessages(m=>[...m,{role:'user',text:'[Image question]'}]);try{const {data,error}=await supabase.functions.invoke('solve-question',{body:{imageBase64:selected.src.split(',')[1],mimeType:selected.mime,language:localStorage.getItem('achara-language')||'en',preferredDepth:'detailed'}});if(error||data?.error)throw Error(data?.error||error?.message||'Image analysis failed');const text=Array.isArray(data?.questions)&&data.questions.length?data.questions.map((q:{questionText:string;answer:string;explanation:string})=>`**${q.questionText}**\n${q.answer}\n${q.explanation}`).join('\n\n'):[data?.answer,data?.explanation].filter(Boolean).join('\n');respond(text||'The question was unclear. Try a clearer image.',true)}catch(e){toast.error(String(e));Attach(selected)}finally{requestLock.current=false;setBusy(false)}}
  async function handle(text:string,spoken=false){
    if(!text.trim())return;

    if(requestLock.current){
      toast.info("Copilot is answering your previous question.");
      return;
    }

    requestLock.current=true;
    stopSpeaking();
    setBusy(true);

    try{
      await handleRequest(text,spoken);
    }catch(error){
      toast.error(error instanceof Error
        ? error.message
        : "Copilot request failed");
    }finally{
      requestLock.current=false;
      setBusy(false);
    }
  }

  async function handleRequest(text:string,spoken=false){
    const query=text.trim();if(!query)return;
    setDraft("");setMessages(m=>[...m,{role:"user",text:query}]);
    const regional=resolveRegionalCommand(query);
    if(regional?.path){navigate(regional.path);respond(regional.feedback,spoken);return;}
    const command=regional?.command || query;
    const q=command.toLowerCase();setTeaching(/explain|teach|learn|understand/.test(q));setFeedback("");
    const modeRequest=q.match(/^(?:please\s+)?(?:switch(?:\s+to)?|change(?:\s+to)?|set(?:\s+mode\s+to)?|enable|activate|use)\s+(?:the\s+)?(personal(?: assistant)?|assistant|exam(?: preparation)?|teacher|revision|quiz)(?:\s+mode)?[.!?]*$/i);
    if(modeRequest){const requested=modeRequest[1];const mode=requested.startsWith('personal')?'assistant':requested.startsWith('exam')?'exam':requested;try{localStorage.setItem('achara-tutor-mode',mode);window.dispatchEvent(new Event('achara:preferences'));respond(`Switched to ${mode==='assistant'?'personal':mode} learning mode.`,spoken);}catch{respond('Could not save the learning mode.',spoken);}return;}
    // Music commands are resolved locally before timer/AI intents (e.g. Play Deep Focus).
    const music=parseMusicCommand(command,!!audio.currentId);
    if(music){
      const current=audio.tracks.find(t=>t.id===audio.currentId);
      if(music.kind==="pause"){audio.pauseMusic();respond(regionalCommandFeedback(regional,current?"Music paused.":"No track is selected."),spoken);return;}
      if(music.kind==="resume"){const ok=await audio.resumeMusic();respond(regionalCommandFeedback(regional,ok?"Music will resume.":"Could not resume music. Select an available track first."),spoken);return;}
      if(music.kind==="next"||music.kind==="previous"){
        const track=await (music.kind==="next"?audio.nextTrack():audio.previousTrack());
        respond(track?`Selected ${track.title}.`:"Could not switch tracks. Check the music library.",spoken);return;
      }
      if(music.kind==="status"){respond(current?`${current.title} is ${audio.playing?"playing":audio.musicRequested?"waiting for voice audio to finish":"paused"}.`:"No track is selected.",spoken);return;}
      if(music.kind==="volume"){audio.setMusicVolume(music.percent/100);respond(`Music volume set to ${music.percent} percent.`,spoken);return;}
      if(music.kind==="play"){
        if(music.ids.length>1){respond("Which Limitless Focus track: Super Concentration or Work and Study?",spoken);return;}
        const track=music.ids.length?audio.tracks.find(t=>t.id===music.ids[0]):current??audio.tracks.find(t=>audio.available.has(t.id))??audio.tracks[0];
        if(!track){respond("Could not find that original recording in the music library.",spoken);return;}
        const ok=await audio.startTrack(track);respond(ok?`Selected ${track.title}. Music will play after voice audio finishes.`:"Could not play this track. Try the music page.",spoken);return;
      }
    }
    // Explicit model navigation; no generated code is executed.
    if(path.pathname==='/study/simulations' && /^(?:rotate|zoom in|zoom out|reset camera|model rotate karo|model ko rotate karo)[.!]?$/i.test(q)){
      window.dispatchEvent(new CustomEvent('achara:lab-camera',{detail:/zoom in/.test(q)?'in':/zoom out/.test(q)?'out':/reset/.test(q)?'reset':'rotate'}));respond('Updated the model view.',spoken);return;
    }
    const openLab=/(?:\b(?:open|show|launch|dikhao|explore|visualize)\b|दिखाओ|खोलो)/i.test(q);
    if(openLab){
      const match=(names:readonly string[])=>[...names].sort((a,b)=>b.length-a.length).find(n=>q.includes(n.toLowerCase()));
      const bio=match(biologyNames)||(/\bdna\b/.test(q)?'DNA double helix':/\bheart\b/.test(q)?'Human heart':/\bbrain\b/.test(q)?'Human brain':undefined),phy=match(physicsNames),cs=match(computerNames)||(/\bcpu\b|hardware/.test(q)?'CPU instruction cycle':/logic gates?/.test(q)?'Logic gates':undefined);
      const subject=bio?'Biology':phy?'Physics':cs?'Computer Science':/computer science/.test(q)?'Computer Science':/biology/.test(q)?'Biology':/physics/.test(q)?'Physics':/circuit/.test(q)?'Circuits':/chemistry|molecular|molecule|compound|bond|structure|atom/.test(q)?'Chemistry':null;
      if(subject||/laborator(?:y|ies)|\blab\b/.test(q)){
        const params=new URLSearchParams();if(subject)params.set('subject',subject);const model=bio||phy||cs;if(model)params.set('model',model);
        if(subject==='Chemistry'){
          const term=query.replace(/^(?:please\s+)?(?:show me|show|open|explore|launch|visualize)\s*/i,'').replace(/^(?:the\s+)?(?:molecular\s+)?(?:structure|model|bonds?)\s+of\s+/i,'').replace(/\s+(?:ka|ki|ke|me|mein)\s+(?:structure|model|bond).*$/i,'').replace(/\s+(?:structure|model|dikhao|दिखाओ)\s*$/i,'').trim();
          if(term&&!/^(?:chemistry|molecular|molecule|virtual|lab|laboratory)(?:\s+(?:lab|laboratory))?$/i.test(term))params.set('compound',term.slice(0,100));
        }
        navigate('/study/simulations?'+params.toString());respond('Opening '+(model||subject||'virtual laboratory')+'.',spoken);return;
      }
    }
    // Deterministic, authorized app actions — never execute generated code.
    const timerIntent = /\b(timer|pomodoro|focus|study session|custom session|deep study)\b/i.test(q);
    const durationMatch = q.match(/(\d{1,3})\s*(?:minutes?|mins?)\b/i);
    if(timerIntent && /\b(start|begin|set|launch|run|create|pause|stop|resume|continue)\b/i.test(q)){
      const pause=/\b(pause|stop)\b/.test(q), resume=/\b(resume|continue)\b/.test(q);
      if(pause){timer.pauseTimer();respond(regionalCommandFeedback(regional,'Focus timer paused.'),spoken);return;}
      if(resume){timer.resumeTimer();respond(regionalCommandFeedback(regional,'Focus timer resumed.'),spoken);return;}
      const custom=/custom/.test(q);
      if(custom&&!durationMatch&&timer.config.presetName!=="Custom"){respond("How many minutes should the new custom session last?",spoken);return;}
      const duration=durationMatch?Math.max(1,Math.min(180,Number(durationMatch[1]))):custom?timer.config.focusDuration:/deep study/.test(q)?60:25;
      if(timer.isRunning&&!window.confirm(`Replace your running timer with a new ${duration}-minute session?`)){
        respond('Current focus session is unchanged.',spoken);return;
      }
      timer.startFreshSession({focusDuration:duration,breakDuration:5,cycles:1,presetName:durationMatch||custom?'Custom':/deep study/.test(q)?'Deep Study':'Pomodoro'});
      respond(regionalCommandFeedback(regional,`A new ${duration}-minute focus session has started.`),spoken);return;
    }
    if(/how (many|much).*hours.*stud|how long.*studied|study time today/.test(q)&&user){
      const today=new Date();today.setHours(0,0,0,0);
      const {data,error}=await supabase.from('focus_sessions').select('focus_duration,cycles_completed').eq('user_id',user.id).gte('created_at',today.toISOString());
      if(error){respond('Could not load study history.',false);return;}
      const total=(data||[]).reduce((sum,s)=>sum+(Number(s.focus_duration)||0)*(Number(s.cycles_completed)||0),0);
      respond(`You have saved ${Math.floor(total/60)} hours and ${total%60} minutes of focused study today.`,spoken);return;
    }
    if(/how (much|long).*focus|time (left|remaining)|timer status/.test(q)){
      respond(`You have ${Math.ceil(timer.timeLeft/60)} minutes left in the current timer. It is ${timer.isRunning?"running":"paused"}.`,spoken);return;
    }
    if(/(open|show|go to)\s+(study|routines|tasks|focus|music|meetings|settings)/.test(q)){
      const section=q.match(/(study|routines|tasks|focus|music|meetings|settings)/)?.[1];
      const routes:Record<string,string>={study:"/study",routines:"/routines",tasks:"/routines",focus:"/focus/timer",music:"/focus/music",meetings:"/focus/meetings",settings:"/settings"};
      if(section){navigate(routes[section]);respond(`Opening ${section}.`,spoken);return;}
    }
    const completeIntent=q.match(/^(?:mark|tick|finish|complete|i finished|i completed)\s+(?:my\s+)?(.+?)(?:\s+(?:task|as done|as complete|completed))?$/i);
    if(completeIntent&&user){
      const taskName=completeIntent[1].trim().toLowerCase();
      setBusy(true);
      try{
        const {data:tasks,error}=await supabase.from('tasks').select('id,title,repeat,scheduled_date,recurrence_days').eq('user_id',user.id);
        if(error)throw error;
        const today=new Date().toLocaleDateString('en-CA');
        const matches=(tasks||[]).filter(t=>t.title.toLowerCase()===taskName||(t.title.toLowerCase().includes(taskName)&&taskName.length>3))
          .filter(t=>t.scheduled_date<=today);
        if(matches.length!==1){respond(matches.length?'Multiple tasks match. Please specify the full task title.':'No matching scheduled task found.',spoken);return;}
        const task=matches[0];
        const result=task.repeat&&task.repeat!=='today'
          ? await supabase.from('task_completions').upsert({task_id:task.id,user_id:user.id,on_date:today},{onConflict:'task_id,user_id,on_date'})
          : await supabase.from('tasks').update({completed:true}).eq('id',task.id).eq('user_id',user.id);
        if(result.error)throw result.error;
        window.dispatchEvent(new CustomEvent('achara:routines-changed'));
        respond(`Marked ${task.title} completed for today.`,spoken);
      }catch(e){respond(`Couldn't mark task complete: ${e instanceof Error?e.message:'Unknown error'}`,false);}
      finally{setBusy(false);}return;
    }
    if(/^(?:please\s+)?(?:add|create|schedule|set|remind me to|make)\b/i.test(q)&&! /\b(questions?|flashcards?|notes|mind maps?|flowcharts?|study material|diagrams?)\b/i.test(q)){
      const task = parseRoutineCommand(query);
      if(!task){respond('Tell me a task and time, for example: Add football at 6 PM today, or Add revision every Monday at 7 PM.',spoken);return;}
      if(!user){respond('Sign in to save a routine.',spoken);return;}
      setBusy(true);
      try{
        const payloads = routinePayloads(task,user.id);
        const {error}=await supabase.from('tasks').insert(payloads);
        if(error)throw error;
        window.dispatchEvent(new CustomEvent('achara:routines-changed'));
        playSound("taskAdded");respond(`Saved ${task.title} at ${task.time} (${task.weekdays.length?'selected weekdays':task.repeat==='daily'?'every day':task.repeat==='weekdays'?'weekdays':task.date}).`,spoken);
      }catch(e){respond(`Task not saved: ${e instanceof Error?e.message:'Unknown error'}`,false);}
      finally{setBusy(false);}return;
    }
    setBusy(true);
    try{
      const history=messages.filter(m=>!/^(copilot backend|copilot connection failed|gemini returned|AI generated no response|I couldn't generate that response|Gemini stopped this response|AI service request failed|Could not contact Copilot|Could not reach Copilot)/i.test(m.text.trim())).slice(-6).map(({role,text})=>({role,text}));
      const language=localStorage.getItem("achara-language")||"en";
      const auto=shouldSpeak(spoken);
      const queue=auto?createSpeechQueue(getLanguageLocale(language),e=>toast.error(String(e))):null;
      const controller=new AbortController();pendingRequest.current=controller;
      let partial='';const started=performance.now();let firstText=false;
      const logSpeech=(e:Event)=>{if((e as CustomEvent).detail?.state==='playing'){console.info('Copilot first audio ms:',Math.round(performance.now()-started));window.removeEventListener('achara:speech-state',logSpeech);}};
      if(auto)window.addEventListener('achara:speech-state',logSpeech);
      const removeMetric=()=>window.removeEventListener('achara:speech-state',logSpeech);
      try {
        const reply=await streamCopilot({message:query,
          libraryEvidence:await getLibraryEvidence(user?.id||"",query).catch(()=>null),history,spoken:auto,
          tutorMode:localStorage.getItem("achara-tutor-mode")||"teacher",context:getPageContext(path.pathname),learningEvidence:learningContext(user?.id||""),language,
          style:localStorage.getItem("achara-answer-style")||"balanced"},delta=>{
          if(controller.signal.aborted)return;
          if(!firstText){firstText=true;console.info('Copilot first text ms:',Math.round(performance.now()-started));}
          partial+=delta;setStreamPreview(partial);queue?.push(delta);
        },controller.signal);
        if(!controller.signal.aborted){respond(reply,spoken,Boolean(queue),suggestedTopic(query)||((/\b(explain|describe|show|diagram|visualize|how does|how do|illustrate)\b/i.test(query))?suggestedTopic(reply):undefined));void queue?.finish().finally(removeMetric);if(!queue)removeMetric();}
      }catch(e){queue?.cancel();removeMetric();if(!controller.signal.aborted)throw e;}
      finally{if(pendingRequest.current===controller)pendingRequest.current=null;setStreamPreview('');}
    }catch(e){respond(e instanceof Error?e.message:"Could not contact Copilot.",false,true);}finally{setBusy(false);}
  }
  // Homepage microphone sends commands here without opening the Copilot panel.
  useEffect(()=>{
    const onCommand=(event:Event)=>{
      const text=(event as CustomEvent<{text:string}>).detail?.text;
      if(text){setVoiceMode(true);void handle(text,true);}
    };
    window.addEventListener('achara:copilot-command',onCommand);
    return()=>window.removeEventListener('achara:copilot-command',onCommand);
  });
  const listen=async()=>{
    if(stopRecording.current){
      stopRecording.current();
      return;
    }

    if(getRecordingState()!=="idle")return;
    try {
      stopSpeaking();setVoiceMode(true);
      stopRecording.current=await beginVoiceRecording(
        text=>{void handle(text,true);},
        message=>{toast.error(message);},
        ()=>{setListening(false);stopRecording.current=null;},
        ()=>setListening(false),
        ()=>setListening(true),
      );
    }catch(err){setListening(false);respond(err instanceof Error?err.message:"Microphone unavailable",false);}
  };
  const startDrag=(event:React.PointerEvent<HTMLButtonElement>)=>{drag.current={dx:event.clientX-pos.x,dy:event.clientY-pos.y,moved:false};event.currentTarget.setPointerCapture(event.pointerId);};
  const moveDrag=(event:React.PointerEvent<HTMLButtonElement>)=>{if(!drag.current)return;const x=Math.max(0,Math.min(window.innerWidth-64,event.clientX-drag.current.dx));const y=Math.max(10,Math.min(window.innerHeight-100,event.clientY-drag.current.dy));if(Math.abs(x-pos.x)>3||Math.abs(y-pos.y)>3)drag.current.moved=true;setPos({x,y});};
  const stopDrag=()=>{const moved=drag.current?.moved;drag.current=null;if(!moved)setOpen(v=>!v);};
  return <>
    <button aria-label="Move or open ĀCHĀRA Copilot" onPointerDown={startDrag} onPointerMove={moveDrag} onPointerUp={stopDrag} onPointerCancel={()=>drag.current=null} style={{position:"fixed",left:pos.x,top:pos.y,touchAction:"none",zIndex:80}} className="h-14 w-14 rounded-full bg-slate-950 shadow-xl ring-2 ring-violet-500 flex items-center justify-center overflow-hidden hover:ring-pink-400 transition-colors">
      <ReactiveMascot busy={busy} listening={listening} feedback={feedback} teaching={teaching}/>
    </button>
    {open&&<section role="dialog" aria-label="ĀCHĀRA Copilot" style={{position:"fixed",right:12,bottom:95,zIndex:79,width:large?"min(96vw,690px)":"min(92vw,390px)",height:large?"min(78vh,650px)":"min(67vh,460px)"}} className="flex flex-col rounded-2xl border border-violet-500/40 bg-background shadow-2xl overflow-hidden">
      <header className="flex items-center justify-between px-3 py-3 border-b bg-muted/40"><span className="font-semibold flex items-center gap-2"><Bot className="h-5 w-5"/>ĀCHĀRA Copilot</span><div className="flex gap-1"><button aria-label="Clear chat history" onClick={()=>{setMessages([]);localStorage.removeItem(storeKey);}} className="p-1"><Trash2 className="w-4 h-4"/></button><button aria-label="Resize chat" onClick={()=>setLarge(v=>!v)} className="p-1">{large?<Minimize2 className="w-4 h-4"/>:<Maximize2 className="w-4 h-4"/>}</button><button aria-label="Minimize chat" onClick={()=>setOpen(false)} className="p-1"><X className="w-4 h-4"/></button></div></header>
      <p className="text-xs px-3 py-1 text-muted-foreground">Context: {path.pathname.startsWith("/study")?"Current study notes":"Current section"} · {voiceMode?"Voice mode":"Text mode"}</p>
      <div ref={chatScroll} className="flex-1 overflow-y-auto p-3 space-y-3" aria-live="polite">{messages.length===0&&<div className="text-sm text-muted-foreground">Ask about your notes, start a focus timer, play available study music, or open Routines.</div>}{messages.map((m,i)=><div key={i} className={`max-w-[93%] rounded-xl px-3 py-2 text-sm whitespace-pre-wrap ${m.role==="user"?"ml-auto bg-violet-600 text-white":"bg-muted text-foreground"}`}><MessageText text={m.text}/>{m.role==="assistant"&&m.visualTopic&&i===messages.length-1&&<VisualSearch key={m.visualTopic+":"+i} topicId={m.visualTopic} automatic compact/>}{m.role==="assistant"&&<button className="mt-1 text-xs text-primary" onClick={()=>{if(shouldSpeak(true))void speakLongText(m.text,getLanguageLocale(localStorage.getItem("achara-language")||"en")).catch(e=>toast.error(String(e)));else toast.error("Speech disabled in Settings")}}>Listen</button>}</div>)}{streamPreview&&<div className="max-w-[93%] rounded-xl px-3 py-2 text-sm whitespace-pre-wrap bg-muted text-foreground">{streamPreview}</div>}{busy&&<Loader2 className="w-5 h-5 animate-spin"/>}</div>
      <VoiceSessionControls/>
      <LibraryScope owner={user?.id||""}/>
{attachment&&<div className="flex items-center gap-2 p-2 border-t"><img className="h-20 max-w-[120px] object-contain" src={attachment.src} alt="Preview question before sending"/><button className="rounded-lg bg-primary px-3 py-2 text-xs" onClick={()=>void solveAttached()}>Solve image</button><button aria-label="Remove image" onClick={()=>Attach(null)}><X size={16}/></button></div>}<input ref={fileInput} type="file" className="hidden" accept="image/jpeg,image/png,image/webp" onChange={e=>{const f=e.target.files?.[0];e.target.value='';if(!f)return;if(f.size>8*1024*1024||!['image/jpeg','image/png','image/webp'].includes(f.type)){toast.error('Choose a supported image under 8 MB');return}const r=new FileReader();r.onload=()=>Attach({src:String(r.result),mime:f.type});r.readAsDataURL(f)}}/><form onSubmit={e=>{e.preventDefault();void handle(draft,false);}} className="border-t p-2 flex gap-2"><input aria-label="Message Copilot" placeholder="Ask a question or give a command" className="min-w-0 flex-1 rounded-xl border bg-background px-3 text-sm" value={draft} onChange={e=>setDraft(e.target.value)}/><button type="button" title="Camera question solver" aria-label="Camera question solver" className="p-2 rounded-lg bg-muted" onClick={()=>fileInput.current?.click()}><Camera className="w-5 h-5"/></button><button type="button" aria-label={listening?"Stop listening":"Speak to Copilot"} onClick={listen} className="p-2 rounded-lg bg-muted">{listening?<MicOff className="w-5 h-5 text-red-500"/>:<Mic className="w-5 h-5"/>}</button><button aria-label="Send message" disabled={busy||!draft.trim()} className="p-2 rounded-lg bg-primary text-primary-foreground"><Send className="w-5 h-5"/></button></form>
    </section>}
  </>;
}
