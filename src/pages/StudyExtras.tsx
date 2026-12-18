import LibraryUploadPanel from "@/components/study/PersonalLibrary";
import LearningHero from "@/components/study/LearningHero";
import GitaComplete from "@/components/study/GitaComplete";
import SubjectLabs from '@/components/study/SubjectLabs';
import CircuitWorkspace from '@/components/study/CircuitWorkspace';
import LearningStudio from '@/components/study/LearningStudio';
import {useEffect,useState} from 'react';
import {Link,useParams} from 'react-router-dom';
import AppLayout from '@/components/layout/AppLayout';
import {useAuth} from '@/contexts/AuthContext';
import {supabase} from '@/integrations/supabase/client';
import {toast} from 'sonner';
import {getLanguageName} from '@/lib/indianLanguages';
import {shouldSpeak} from '@/lib/speechPreferences';
import {speakLongText,stopSpeaking,pauseSpeaking,resumeSpeaking} from '@/components/voice/VoiceButton';
import {useStudyAudio} from '@/contexts/StudyAudioContext';
import {prepareFileForSummary,SUMMARIZER_ACCEPT} from '@/lib/notesFiles';
import {getLanguageLocale} from '@/lib/indianLanguages';
type Lesson={id:string;title:string;notes:string;done:boolean};
type Course={id:string;title:string;lessons:Lesson[]};
const basics:Course={id:'cyber-basics',title:'Cybersecurity fundamentals',lessons:[{id:'passwords',title:'Protect your accounts',notes:'Use unique strong passwords, a password manager and multifactor authentication. Never share verification codes.',done:false},{id:'phishing',title:'Recognize phishing',notes:'Check the sender and destination before opening links. Be cautious about urgent requests for credentials. Report suspicious messages.',done:false},{id:'updates',title:'Keep devices secure',notes:'Update software regularly, back up important files, and use trusted software sources. Only practice security testing on systems you have explicit permission to test.',done:false}]};
function Courses(){
  return <div className="space-y-8">
    <></>
    <PersonalCourses/>
  </div>;
}
function PersonalCourses(){const {user}=useAuth();const key='achara-courses-v35:'+user?.id;const [courses,setCourses]=useState<Course[]>(()=>{try{const saved=JSON.parse(localStorage.getItem(key)||'[]');
const items=Array.isArray(saved)?saved:[];
const legacy=items.find(c=>c.id==='cyber-basics');

if(legacy){
  try{
    localStorage.setItem(key+':legacy-backup',JSON.stringify(legacy));
  }catch{/* preserve other courses */}
}

return items.filter(c=>c.id!=='cyber-basics');
}catch{return []}});const [title,setTitle]=useState(''),[lesson,setLesson]=useState(''),[notes,setNotes]=useState(''),[selected,setSelected]=useState(courses[0]?.id||'');const active=courses.find(c=>c.id===selected);useEffect(()=>{localStorage.setItem(key,JSON.stringify(courses));},[courses,key]);const update=(fn:(c:Course)=>Course)=>setCourses(old=>old.map(c=>c.id===selected?fn(c):c));return <section className="space-y-4"><p className="text-sm text-muted-foreground">Your personal library. Create your own courses and organize study notes.</p><form className="flex gap-2" onSubmit={e=>{e.preventDefault();if(!title.trim())return;const id=crypto.randomUUID();setCourses(old=>[...old,{id,title:title.trim(),lessons:[]}]);setSelected(id);setTitle('')}}><input className="border rounded-lg bg-background p-2 flex-1 min-w-0" placeholder="New course title" value={title} onChange={e=>setTitle(e.target.value)}/><button className="bg-primary text-primary-foreground rounded-lg px-3">Create</button></form><div className="flex flex-wrap gap-2">{courses.map(c=><button key={c.id} className={'rounded-lg border px-3 py-2 '+(selected===c.id?'bg-primary text-primary-foreground':'')} onClick={()=>setSelected(c.id)}>{c.title}</button>)}</div>{active&&<div className="glass-card rounded-2xl p-4 space-y-3"><h2 className="font-semibold">{active.title}</h2><p className="text-xs text-muted-foreground">{active.lessons.filter(l=>l.done).length} / {active.lessons.length} lessons marked complete</p>{active.lessons.map(l=><article key={l.id} className="border rounded-xl p-3"><label className="flex items-center gap-2"><input type="checkbox" checked={l.done} onChange={e=>update(c=>({...c,lessons:c.lessons.map(x=>x.id===l.id?{...x,done:e.target.checked}:x)}))}/><strong>{l.title}</strong></label><p className="whitespace-pre-wrap text-sm mt-2">{l.notes}</p></article>)}{active.lessons.length>0&&active.lessons.every(l=>l.done)&&<button className="border rounded-lg p-2" onClick={()=>{const blob=new Blob([`ĀCHĀRA — Personal course completion record\nCourse: ${active.title}\nDate: ${new Date().toLocaleDateString()}\nAll lessons self-marked complete. Not accredited; does not certify mastery.`],{type:'text/plain'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='achara-completion.txt';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}}>Download completion record</button>}<form className="space-y-2" onSubmit={e=>{e.preventDefault();if(!lesson.trim()||!notes.trim())return;update(c=>({...c,lessons:[...c.lessons,{id:crypto.randomUUID(),title:lesson.trim(),notes:notes.trim(),done:false}]}));setLesson('');setNotes('')}}><input className="w-full border rounded-lg bg-background p-2" placeholder="Lesson title" value={lesson} onChange={e=>setLesson(e.target.value)}/><textarea className="w-full border rounded-lg bg-background p-2 min-h-28" placeholder="Your notes" value={notes} onChange={e=>setNotes(e.target.value)}/><label className="block text-xs">Import a text note <input type="file" accept=".txt,.md" onChange={async e=>{const f=e.target.files?.[0];if(f&&f.size<=300000)setNotes(await f.text());else if(f)toast.error('Choose a text file under 300 KB')}}/></label><button className="bg-primary text-primary-foreground rounded-lg px-3 py-2">Add lesson</button></form></div>}</section>}

const chapterOne = [
  {
    id:'1.1',
    text:'धृतराष्ट्र उवाच । धर्मक्षेत्रे कुरुक्षेत्रे समवेता युयुत्सवः । मामकाः पाण्डवाश्चैव किमकुर्वत सञ्जय ॥',
    reading:'dhritarashtra uvacha, dharma-kshetre kuru-kshetre, samaveta yuyutsavah, mamakah pandavash chaiva, kim akurvata sanjaya',
    meaning:'Dhritarashtra asks Sanjaya what his sons and the sons of Pandu did after assembling at Kurukshetra, eager for battle.',
    hindi:'धृतराष्ट्र संजय से पूछते हैं कि कुरुक्षेत्र में एकत्र हुए उनके पुत्रों और पाण्डु के पुत्रों ने क्या किया।',
    question:'Who asks the opening question in the Bhagavad Gita?',
    options:['Arjuna','Dhritarashtra','Krishna','Sanjaya'],
    correct:1
  },
  {
    id:'1.2',
    text:'सञ्जय उवाच । दृष्ट्वा तु पाण्डवानीकं व्यूढं दुर्योधनस्तदा । आचार्यमुपसङ्गम्य राजा वचनमब्रवीत् ॥',
    reading:'sanjaya uvacha, drishtva tu pandavanikam, vyudham duryodhanas tada, acharyam upasangamya, raja vachanam abravit',
    meaning:'Sanjaya says that Duryodhana, seeing the Pandava army assembled in formation, approaches his teacher and speaks.',
    hindi:'संजय बताते हैं कि पाण्डवों की सेना देखकर दुर्योधन अपने आचार्य के पास जाकर उनसे बात करता है।',
    question:'Who approaches his teacher in verse 1.2?',
    options:['Sanjaya','Krishna','Duryodhana','Dhritarashtra'],
    correct:2
  }
];

function Gita(){
  const {user}=useAuth();
  const audio=useStudyAudio();
  const key='achara-gita-v36:'+user?.id;
  const language=localStorage.getItem('achara-language')||'en';
  const [videoLanguage,setVideoLanguage]=useState(language==='hi'||language==='hinglish'?'hi':'en');
  const [stage,setStage]=useState(-1);
  const [unlocked,setUnlocked]=useState(()=>{
    const n=Number(localStorage.getItem(key)||0);
    return Number.isFinite(n)?Math.max(0,Math.min(2,n)):0;
  });
  const [answer,setAnswer]=useState(-1);
  const [passed,setPassed]=useState(false);
  const [output,setOutput]=useState('');
  const [busy,setBusy]=useState(false);
  const [videoError,setVideoError]=useState(false);
  const [step,setStep]=useState(0);
  const v=chapterOne[Math.max(0,stage)];

  useEffect(()=>()=>stopSpeaking(),[]);

  function openVerse(i:number){
    stopSpeaking();
    setStage(i);
    setAnswer(-1);
    setPassed(false);
    setStep(0);
    setOutput('');
  }

  async function listen(text:string,locale:string){
    if(!shouldSpeak(true)){
      toast.error('Enable speech in Settings');
      return;
    }
    try{await speakLongText(text,locale);}
    catch(e){toast.error(String(e));}
  }

  async function explain(){
    setBusy(true);
    try{
      const {data,error}=await supabase.functions.invoke('copilot-chat',{
        body:{
          message:`Explain Bhagavad Gita verse ${v.id} in ${getLanguageName(language)}. Sanskrit: ${v.text}. Distinguish translation from interpretation. Give historical or narrative context and one everyday example. Do not invent claims.`,
          history:[],context:'',language,style:'balanced'
        }
      });
      if(error||!data?.reply)throw new Error(data?.error||error?.message||'Explanation unavailable');
      setOutput(data.reply);
    }catch(e){toast.error(String(e));}
    finally{setBusy(false);}
  }

  function check(){
    if(answer!==v.correct){
      toast.error('Review the verse and try again');
      return;
    }
    setPassed(true);
    const next=Math.max(unlocked,stage+1);
    setUnlocked(next);
    localStorage.setItem(key,String(next));
    toast.success('Lesson completed');
  }

  const button='rounded-xl border px-4 py-2 text-sm hover:bg-muted';
  return <section className="space-y-4">
    <div className="glass-card rounded-2xl p-5">
      <p className="text-xs text-primary uppercase tracking-wider">Āchāra Learning</p>
      <h2 className="text-2xl font-serif mt-2">Bhagavad Gita</h2>
      <p className="text-sm text-muted-foreground mt-2">Learn one verse at a time through listening, meaning and practice.</p>
      <p className="text-sm mt-3">Progress: {unlocked}/2 starter verses completed</p>
      <progress className="w-full accent-primary" max={2} value={unlocked}/>
    </div>

    <div className="flex flex-wrap gap-2">
      <button className={button} onClick={()=>openVerse(-1)}>Introduction</button>
      {chapterOne.map((x,i)=>
        <button key={x.id} disabled={i>unlocked}
          className={button+' disabled:opacity-40'} onClick={()=>openVerse(i)}>
          {i>unlocked?'🔒 ':''}Verse {x.id}
        </button>
      )}
    </div>

    {stage<0?
      <div className="glass-card rounded-2xl p-4 space-y-4">
        <h3 className="font-semibold">Lesson 0 — Introduction</h3>
        <select className="border rounded-xl bg-background p-2"
          value={videoLanguage} onChange={e=>{
            stopSpeaking();
            setVideoLanguage(e.target.value);
            setVideoError(false);
          }}>
          <option value="en">English</option>
          <option value="hi">हिन्दी</option>
        </select>
        {!videoError?<video key={videoLanguage}
          className="w-full rounded-xl bg-black"
          src={'/courses/gita/videos/intro-'+videoLanguage+'.mp4'}
          controls playsInline preload="metadata"
          onError={()=>setVideoError(true)}
          onPlay={()=>{
            stopSpeaking();
            audio.pauseMusic();
            audio.ambient.stop();
            audio.lofi.stop();
            audio.beats.stop();
          }}/>:<p className="text-sm text-muted-foreground">Introduction video is not available on this device.</p>}
        <p>The Bhagavad Gita is a philosophical and spiritual dialogue within the Mahabharata. Krishna guides Arjuna as he faces a difficult moral decision. This course begins with Chapter 1.</p>
        <button className="lotus-gradient rounded-xl p-3 text-primary-foreground"
          onClick={()=>openVerse(0)}>Begin Chapter 1</button>
      </div>
    :
      <div className="glass-card rounded-2xl p-5 space-y-4">
        <p className="text-xs text-primary">Chapter 1 · Verse {v.id.split('.')[1]}</p>
        <p className="text-sm text-muted-foreground">Step {step+1} of 3</p>
        {step===0&&<>
          <h3 className="font-semibold">Listen and practice</h3>
          <p lang="sa" className="text-2xl leading-loose">{v.text}</p>
          <p className="text-sm">{v.reading}</p>
          <button className={button} onClick={()=>void listen(v.text,'hi-IN')}>Listen to verse</button>
          <p className="text-xs text-muted-foreground">AI pronunciation is a practice aid, not a verified Sanskrit recitation.</p>
          <button className={button} onClick={()=>{stopSpeaking();setStep(1)}}>Continue to meaning</button>
        </>}
        {step===1&&<>
          <h3 className="font-semibold">Meaning and explanation</h3>
          <p>{language==='hi'?v.hindi:v.meaning}</p>
          <button className={button} onClick={()=>void listen(language==='hi'?v.hindi:v.meaning,language==='hi'?'hi-IN':'en-IN')}>Listen to meaning</button>
          <button className={button} disabled={busy} onClick={()=>void explain()}>{busy?'Preparing…':'Explain in '+getLanguageName(language)}</button>
          {output&&<div className="space-y-3">
            <p className="whitespace-pre-wrap">{output}</p>
            <button className={button} onClick={()=>void listen(output,getLanguageLocale(language))}>Listen to explanation</button>
          </div>}
          <button className={button} onClick={()=>{stopSpeaking();setStep(2)}}>Take assessment</button>
        </>}
        {step===2&&<>
          <h3 className="font-semibold">{v.question}</h3>
          {v.options.map((option,i)=><label key={option}
            className="flex gap-3 p-3 border rounded-xl">
            <input type="radio" name="gita-answer" checked={answer===i}
              disabled={passed} onChange={()=>setAnswer(i)}/>
            {option}
          </label>)}
          {!passed?<button className={button} disabled={answer<0} onClick={check}>Check answer</button>:
            <div className="space-y-2">
              <p className="text-primary">Correct! Lesson completed.</p>
              {stage+1<chapterOne.length?
                <button className={button} onClick={()=>openVerse(stage+1)}>Next verse</button>:
                <p>Starter course completed. More verses can be added later.</p>}
            </div>}
          <button className={button} onClick={()=>setStep(1)}>Review meaning</button>
        </>}
        <button className={button} onClick={()=>stopSpeaking()}>Stop narration</button>
      </div>
    }
  </section>;
}

function NotesAudio(){
  const [file,setFile]=useState<File|null>(null);
  const [text,setText]=useState('');
  const [busy,setBusy]=useState(false);
  const language=localStorage.getItem('achara-language')||'en';

  useEffect(()=>()=>stopSpeaking(),[]);

  async function prepare(){
    if(!file||busy)return;
    stopSpeaking();
    setBusy(true);
    try{
      const prepared=await prepareFileForSummary(file);
      if(prepared.text){
        setText(prepared.text);
      }else{
        const {data,error}=await supabase.functions.invoke('summarize-notes',{
          body:{files:[prepared],language,preferredDepth:'detailed'}
        });
        if(error||!data?.content)throw new Error(data?.error||error?.message||'Could not read notes');
        setText(data.content);
      }
    }catch(e){toast.error(String(e));}
    finally{setBusy(false);}
  }

  async function play(){
    if(!shouldSpeak(true))return toast.error('Enable speech in Settings');
    try{await speakLongText(text,getLanguageLocale(language));}
    catch(e){toast.error(String(e));}
  }

  return <section className="glass-card rounded-2xl p-5 space-y-4">
    <h2 className="text-xl font-serif">Your notes, spoken aloud</h2>
    <p className="text-sm text-muted-foreground">Choose a file or paste notes. Prepare the text, then listen.</p>
    <input type="file" accept={SUMMARIZER_ACCEPT} onChange={e=>{
      stopSpeaking();setFile(e.target.files?.[0]||null);setText('');
    }}/>
    <button className="lotus-gradient rounded-xl p-3 text-primary-foreground"
      disabled={!file||busy} onClick={()=>void prepare()}>{busy?'Preparing…':'Prepare notes'}</button>
    <textarea className="w-full min-h-32 rounded-xl border bg-background p-3"
      placeholder="Or paste your own notes here" value={text}
      onChange={e=>setText(e.target.value)}/>
    {text.trim()&&<div className="flex flex-wrap gap-2">
      <button className="border rounded-xl p-2" disabled={!text.trim()} onClick={()=>void play()}>Listen</button>
      <button className="border rounded-xl p-2" onClick={()=>pauseSpeaking()}>Pause</button>
      <button className="border rounded-xl p-2" onClick={()=>void resumeSpeaking().catch(e=>toast.error(String(e)))}>Resume</button>
      <button className="border rounded-xl p-2" onClick={()=>stopSpeaking()}>Stop</button>
    </div>}
  </section>;
}

function Simulations(){const [voltage,V]=useState(6),[resistors,R]=useState([100,220]),[parallel,P]=useState(false),[closed,C]=useState(true),[angle,A]=useState(45);const resistance=parallel?1/resistors.reduce((s,r)=>s+1/r,0):resistors.reduce((s,r)=>s+r,0);const current=closed?voltage/resistance:0;return <section className="space-y-4"><div className="glass-card rounded-2xl p-4 space-y-3"><h2 className="font-semibold">Virtual DC circuit builder</h2><p className="text-xs text-muted-foreground">Ideal virtual components only. No real electrical wiring instructions.</p><svg viewBox="0 0 320 200" className="w-full max-w-md mx-auto" role="img" aria-label="Virtual resistor circuit"><g fill="none" stroke="currentColor" strokeWidth="2"><path d="M40 90V25H90M40 110v65h240V110M280 90V25H230"/><path d="M25 90h30m-23 20h16"/><path d={closed?'M280 90v20':'M280 90l18 -16'}/>{parallel?<><path d={`M90 25V${35+resistors.length*25} M230 25V${35+resistors.length*25}`}/>{resistors.map((r,i)=><g key={i}><path d={`M90 ${60+i*25}H140 M180 ${60+i*25}H230`}/><rect x="140" y={52+i*25} width="40" height="16" fill="hsl(var(--background))"/><text x="160" y={64+i*25} textAnchor="middle" fontSize="8" fill="currentColor" stroke="none">{r} Ω</text></g>)}</>:resistors.map((r,i)=>{const span=140/resistors.length,x=90+i*span,w=span*.65;return <g key={i}><path d={`M${x} 25h${(span-w)/2}m${w} 0h${(span-w)/2}`}/><rect x={x+(span-w)/2} y="17" width={w} height="16" fill="hsl(var(--background))"/><text x={x+span/2} y="13" textAnchor="middle" fontSize="9" fill="currentColor" stroke="none">{r} Ω</text></g>})}</g><text x="10" y="80" fontSize="11" fill="currentColor">{voltage} V</text><text x="120" y="191" fill="currentColor" fontSize="11">{(current*1000).toFixed(2)} mA</text></svg><label className="block">Voltage: {voltage} V<input type="range" min="1" max="12" value={voltage} className="w-full" onChange={e=>V(+e.target.value)}/></label>{resistors.map((r,i)=><label key={i} className="block">R{i+1}: {r} Ω<input className="w-full" type="range" min="10" max="1000" step="10" value={r} onChange={e=>R(old=>old.map((x,j)=>i===j?+e.target.value:x))}/></label>)}<div className="flex flex-wrap gap-2"><button disabled={resistors.length>=4} className="border rounded p-2" onClick={()=>R(a=>[...a,100])}>Add resistor</button><button disabled={resistors.length<=1} className="border rounded p-2" onClick={()=>R(a=>a.slice(0,-1))}>Remove resistor</button><button className="border rounded p-2" onClick={()=>P(x=>!x)}>{parallel?'Parallel':'Series'}</button><button className="border rounded p-2" onClick={()=>C(x=>!x)}>{closed?'Switch closed':'Switch open'}</button></div><p>Equivalent resistance: {resistance.toFixed(2)} Ω · Current: {(current*1000).toFixed(2)} mA</p></div><div className="glass-card rounded-2xl p-4 space-y-3"><h2 className="font-semibold">Projectile motion (ideal model)</h2><svg viewBox="0 0 320 170" className="w-full max-w-md mx-auto"><path d="M10 155H310" stroke="currentColor"/><polyline points={Array.from({length:41},(_,i)=>{const t=i/40,a=angle*Math.PI/180;return `${10+280*Math.sin(2*a)*t},${155-140*Math.sin(a)**2*4*t*(1-t)}`}).join(' ')} fill="none" stroke="#d65f8b" strokeWidth="3"/></svg><label>Launch angle: {angle}°<input className="w-full" type="range" min="5" max="85" value={angle} onChange={e=>A(+e.target.value)}/></label><p className="text-xs text-muted-foreground">Ideal trajectory at a fixed initial speed, ignoring air resistance.</p></div></section>}
function LibraryWorkspace(){const {user}=useAuth();const [tab,Tab]=useState<'documents'|'audio'|'courses'>('documents');return <section className="max-w-5xl mx-auto space-y-4"><p className="text-sm text-muted-foreground">Read, organize and listen to your own study materials.</p><div className="grid grid-cols-3 gap-2" role="group" aria-label="Library sections">{(['documents','audio','courses'] as const).map(t=><button key={t} onClick={()=>Tab(t)} className={'border rounded-xl p-3 text-sm '+(tab===t?'bg-primary/15 border-primary':'bg-card')}>{t==='documents'?'My documents':t==='audio'?'Notes to Audio':'Personal courses'}</button>)}</div>{tab==='documents'?<LibraryUploadPanel/>:tab==='audio'?<NotesAudio/>:<Courses key={user?.id}/>}</section>}
export default function StudyExtras(){const{section}=useParams();const{user}=useAuth();return <AppLayout><div className="max-w-6xl mx-auto p-4 sm:p-6 space-y-4"><Link
    to='/study'
    className="text-primary text-sm">
    ← Study
  </Link><h1 className="text-2xl font-serif">{section==='library'?'Personal Library':section==='courses'?'Courses':section==='gita'?'Bhagavad Gita':section==='simulations'?'Interactive simulations':section==='audio'?'Notes to Audio':'Study'}</h1>{
section==='courses'?<>
  {/* ACHARA_LIBRARY_NAV_V2 */}

  <Link to="/study/library"
    className="glass-card rounded-2xl p-4 flex items-center justify-between gap-3">

    <div>
      <h2 className="font-semibold">Personal Library</h2>
      <p className="text-xs text-muted-foreground">
        My textbooks, notes and personal courses
      </p>
    </div>

    <span className="text-primary text-xl">›</span>
  </Link>

  <LearningStudio/>

</>:section==='library'?<>
          <LibraryWorkspace/>
        </>
:section==='gita'?<><LearningHero art="gita" title="Bhagavad Gita" description="Explore the chapters, Sanskrit verses, meanings and reflective learning at your own pace."/><GitaComplete/></>:section==='audio'?<NotesAudio/>:section==='simulations'?<div className="achara-lab-viewport"><SubjectLabs/><a className="block text-xs text-muted-foreground mt-4" href={import.meta.env.BASE_URL+'lab-assets/credits.html'} target="_blank" rel="noreferrer">3D resource credits and licences</a></div>:<p>Section not found.</p>}</div></AppLayout>}
