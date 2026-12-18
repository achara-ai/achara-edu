import {useEffect,useState,useRef} from 'react';
import {useLocation} from 'react-router-dom';
import {Timer, Play, Pause, Coffee, Check, Minus} from 'lucide-react';
import {useAuth} from '@/contexts/AuthContext';
import {useFocusTimer} from '@/contexts/FocusTimerContext';
import {supabase} from '@/integrations/supabase/client';
import {toast} from 'sonner';
import SessionDetails,{type Details} from './SessionDetails';
import {readAcademic} from '@/lib/academicProfile';
type Clock={id:string;ms:number;start:number|null;rest:number|null;details:Details};
const elapsed=(c:Clock)=>c.ms+(c.start===null?0:Math.max(0,Date.now()-c.start));
export default function StudyStopwatch(){const {user}=useAuth();return user?<ClockView key={user.id} owner={user.id}/>:null;}
function ClockView({owner}:{owner:string}){
 const loc=useLocation(),timer=useFocusTimer(),key='achara-stopwatch:'+owner;
 const course=/^\/study\/(academic|courses|gita)(\/|$)/.test(loc.pathname);
 const [c,C]=useState<Clock|null>(()=>{try{return JSON.parse(localStorage.getItem(key)||'null')}catch{return null}}),[open,O]=useState(false),[save,S]=useState(false),[,tick]=useState(0);const lock=useRef(false);
 useEffect(()=>{if(!course){C(v=>v&&v.start!==null?{...v,ms:elapsed(v),start:null}:v);O(false);S(false)}},[course]);
 useEffect(()=>{try{localStorage.setItem(key,JSON.stringify(c))}catch{}},[key,c]);
 useEffect(()=>{if(!c)return;const id=setInterval(()=>tick(x=>x+1),500);return()=>clearInterval(id)},[!!c]);
 useEffect(()=>{if(c?.rest&&c.rest<=Date.now()){C(v=>v?{...v,rest:null}:v);toast('Break finished. Resume when ready.')}},[c, c?.rest?Math.ceil((c.rest-Date.now())/1000):0]);
 const begin=()=>{if(!timer.isHydrated||timer.state!=='idle'){toast.error('Save or reset your existing focus timer first.');return;}const context=document.querySelector<HTMLElement>('[data-study-subject]');const subject=context?.dataset.studySubject||(loc.pathname.includes('/gita')?'Bhagavad Gita':loc.pathname.includes('/courses')?'Skills':course?'Academic':'Unknown');C({id:crypto.randomUUID(),ms:0,start:Date.now(),rest:null,details:{study_source:'achara',subject,topic:context?.dataset.studyTopic||'Unknown',confidence:null}});O(true)};
 const pause=()=>C(v=>v?{...v,ms:elapsed(v),start:null}:v);
 const persist=async(d:Details)=>{if(!c||lock.current)return;lock.current=true;try{const minutes=Math.floor(elapsed(c)/60000);if(minutes<1)throw Error('Study for at least one minute');const {error}=await supabase.from('focus_sessions').upsert({id:c.id,user_id:owner,...d,focus_duration:minutes,break_duration:5,cycles_target:1,cycles_completed:1,preset_name:'Stopwatch',completed:true},{onConflict:'id',ignoreDuplicates:true});if(error)throw error;C(null);S(false);O(false);toast.success('Study session saved');}finally{lock.current=false}};
 if(!course)return null;
 const seconds=c?Math.floor(elapsed(c)/1000):0, fmt=(n:number)=>[Math.floor(n/3600),Math.floor(n/60)%60,n%60].map(x=>String(x).padStart(2,'0')).join(':');
 return <div className="fixed right-4 bottom-24 z-[65] max-w-[calc(100vw-2rem)]">
 {open?<section className="bg-card border border-border rounded-3xl p-4 shadow-2xl space-y-4 w-72 max-w-full">
 <header className="flex items-center justify-between"><div><h2 className="font-serif text-lg">Study stopwatch</h2><p className="text-xs text-muted-foreground">{c?.details.subject||'ĀCHĀRA Study'}</p></div><button aria-label="Minimise stopwatch" onClick={()=>O(false)} className="p-2 rounded-full bg-muted"><Minus size={16}/></button></header>
 <div className="mx-auto w-40 h-40 rounded-full border-4 border-primary/40 flex flex-col items-center justify-center"><small className="uppercase text-xs text-muted-foreground">{c?.rest?'Break':c?.start!=null?'Studying':c?'Paused':'Ready'}</small><span className="font-serif text-3xl tabular-nums">{fmt(seconds)}</span></div>
 {c?.rest&&<p className="text-center text-sm">Break: {fmt(Math.max(0,Math.ceil((c.rest-Date.now())/1000)))}</p>}
 {!c?<button className="w-full lotus-gradient rounded-full p-3 flex justify-center gap-2" onClick={begin}><Play size={18}/>Start study</button>:<><div className="grid grid-cols-2 gap-2"><button className="border rounded-xl p-3 flex items-center justify-center gap-2" disabled={!!c.rest} onClick={()=>c.start!==null?pause():timer.state==='idle'?C({...c,start:Date.now()}):toast.error('Finish the other timer first')}>{c.start!==null?<Pause size={16}/>:<Play size={16}/>} {c.start!==null?'Pause':'Resume'}</button><button className="border rounded-xl p-3 flex items-center justify-center gap-2" disabled={!!c.rest} onClick={()=>C({...c,ms:elapsed(c),start:null,rest:Date.now()+300000})}><Coffee size={16}/>5 min break</button></div><button className="w-full lotus-gradient rounded-full p-3 flex items-center justify-center gap-2 disabled:opacity-50" disabled={seconds<60} onClick={()=>{pause();S(true)}}><Check size={18}/>Save session</button><button className="w-full text-xs text-muted-foreground" onClick={()=>{if(confirm('Discard this unsaved session?'))C(null)}}>Discard session</button></>}
 </section>:<button aria-label="Open study stopwatch" className="rounded-full lotus-gradient shadow-lg p-3 flex flex-col items-center" onClick={()=>O(true)}><Timer size={23}/>{c&&<small className="tabular-nums">{fmt(seconds)}</small>}</button>}
 {save&&c&&<SessionDetails minutes={Math.floor(elapsed(c)/60000)} subjects={readAcademic(owner).subjects} initial={c.details} onSave={d=>persist({...d,study_source:c.details.study_source})} onDiscard={()=>{C(null);S(false)}}/>}</div>;
}
