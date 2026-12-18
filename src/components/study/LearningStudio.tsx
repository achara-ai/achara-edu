import {recordAttempt} from '@/lib/assessmentHistory';
import {useSearchParams} from "react-router-dom";
import WebPractice from "./WebPractice";
import {changeEvent} from "@/lib/learningProgress";
import {gradeQuiz} from "@/lib/quizFeedback";

import {useEffect,useState} from "react";
import {useAuth} from "@/contexts/AuthContext";
import {speakLongText,stopSpeaking} from "@/components/voice/VoiceButton";
import {toast} from "sonner";
import curriculum from "./advancedCurriculum.json";

type Course={
  id:string;
  title:string;
  lessons:[string,string,string,string,string[],number][];
};

const courses=curriculum as unknown as Course[];

type Progress={
  passed:number;
  reviews:Record<number,string>;
  weak?:Record<number,number>;
};

function load(key:string):Progress{
  try{
    const data=JSON.parse(localStorage.getItem(key)||"null");
    return {
      passed:Math.max(0,Math.floor(Number(data?.passed)||0)),
      reviews:data?.reviews&&typeof data.reviews==="object"
        ?data.reviews:{}, weak:data?.weak&&typeof data.weak==="object"?data.weak:{}
    };
  }catch{return {passed:0,reviews:{}};}
}

export default function LearningStudio(){
  const {user}=useAuth();
  const [params,setParams]=useSearchParams();
  const requested=params.get("course");
  const selected=courses.some(c=>c.id===requested)?requested!:"python";
  const requestedLesson=params.has("lesson")?Number(params.get("lesson")):undefined;
  const setSelected=(id:string)=>setParams({course:id});
  const course=courses.find(c=>c.id===selected)!;

  return <section className="space-y-4">
    <h2 className="font-serif text-2xl">Guided learning</h2>
    <p className="text-sm text-muted-foreground">
      Learn, practise, assess and revise.
    </p>
    <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
      {courses.map(c=>
        <button key={c.id}
          onClick={()=>{stopSpeaking();setSelected(c.id)}}
          className={"glass-card p-4 rounded-2xl text-left overflow-hidden transition-colors hover:border-primary/50 focus-visible:ring-2 focus-visible:ring-primary "+
            (selected===c.id?"ring-2 ring-primary":"")}>
          {<img className="rounded-xl mb-3 w-full h-24 object-cover" alt="" src={`/learning-v210/${c.id==="cybersecurity"?"cyber":c.id}.webp`}/>}<strong>{c.title}</strong>
          <p className="text-xs mt-1">
            {c.lessons.length} guided lessons
          </p>
        </button>
      )}
    </div>
    <Player key={(user?.id||"guest")+selected+String(requestedLesson)}
      course={course} owner={user?.id||"guest"} requestedLesson={requestedLesson}/>
  </section>
}

function Player({course,owner,requestedLesson}:{
  course:Course;owner:string;requestedLesson?:number
}){
  const key="achara-advanced-course:"+owner+":"+course.id;
  const [progress,setProgress]=useState(()=>load(key));
  const passed=Math.min(progress.passed,course.lessons.length);

  const [index,setIndex]=useState(
    Number.isInteger(requestedLesson)&&requestedLesson!>=0&&requestedLesson!<=passed?Math.min(requestedLesson!,course.lessons.length-1):Math.min(passed,course.lessons.length-1)
  );
  const [answer,setAnswer]=useState<number|null>(null);
  const [result,setResult]=useState("");
  const [busy,setBusy]=useState(false);
  const [title,explanation,example,question,options,correct]
    =course.lessons[index];

  useEffect(()=>()=>stopSpeaking(),[]);

  function save(next:Progress){
    setProgress(next);
    try{localStorage.setItem(key,JSON.stringify(next));window.dispatchEvent(new Event(changeEvent))}
    catch{toast.error("Could not save progress");}
  }

  function select(next:number){
    stopSpeaking();
    setIndex(next);
    setAnswer(null);
    setResult("");
  }

  function assess(){
    if(answer===null)return;

    const success=gradeQuiz(answer===correct);
    recordAttempt(owner,{subject:course.title,chapter:course.title,topic:course.lessons[index][0],correct:success,at:Date.now(),kind:"skill"});

    if(success&&index===passed)toast.success("Lesson completed · +25 XP");
    setResult(success
      ?"Correct. You can continue or revise."
      :"Not quite. The correct answer is: "+options[correct]+". Review the explanation above, then try explaining why it is correct.");

    const date=new Date();
    date.setDate(date.getDate()+(success?3:1));

    save({
      passed:success?Math.max(passed,index+1):passed,
      weak:{...progress.weak,[index]:success?0:(progress.weak?.[index]||0)+1},
      reviews:{
        ...progress.reviews,
        [index]:date.toISOString()
      }
    });
  }

  const due=Object.entries(progress.reviews)
    .filter(([i,date])=>Number(i)<=passed&&
      new Date(date).getTime()<=Date.now());

  async function listen(){
    if(busy){stopSpeaking();setBusy(false);return;}

    setBusy(true);
    try{
      await speakLongText(title+". "+explanation,"en-IN");
    }catch(e){toast.error(String(e))}
    finally{setBusy(false)}
  }

  return <article data-study-subject={course.title} className="glass-card rounded-2xl p-5 space-y-4">
    <p className="text-sm">
      {passed} / {course.lessons.length} lessons completed
    </p>

    <progress data-tone="skill" aria-label="Course completion" className="w-full"
      value={passed} max={course.lessons.length}/>

    {due.length>0&&
      <div className="border rounded-xl p-3 space-y-2">
        <strong>Revision due</strong>
        {due.map(([i])=>
          <button className="block text-primary text-sm"
            key={i} onClick={()=>select(Number(i))}>
            Review {course.lessons[Number(i)]?.[0]}
          </button>
        )}
      </div>}

    <div className="flex flex-wrap gap-2">
      
<details data-achara-lesson-list="true"
  className="group block w-full basis-full border rounded-xl p-3">
  <summary className="cursor-pointer font-medium text-sm">
    Course lessons — expand / collapse
  </summary>
  <div className="hidden group-open:flex flex-wrap gap-2 mt-3 max-h-48 overflow-y-auto">
    {course.lessons.map((item,i)=>
        <button key={i} disabled={i>passed}
          onClick={()=>select(i)}
          className={"border rounded-lg px-3 py-2 text-left text-xs "+
            "disabled:opacity-40 "+(index===i?"ring-2 ring-primary":"")}>
          {i+1}. {item[0]}{i<passed?" ✓":i>passed?" Locked":""}
        </button>
      )}
  </div>
</details>

    </div>

    <p className="text-xs uppercase tracking-wider text-primary">Learn · Lesson {index+1}</p><h3 className="text-xl font-semibold">{title}</h3>
    <p className="leading-relaxed">{explanation}</p>

    <button className="bg-primary text-primary-foreground rounded-xl p-3"
      onClick={()=>void listen()}>
      {busy?"Stop narration":"Listen to lesson"}
    </button>

    <p className="text-xs uppercase tracking-wider text-primary">Practise · Worked example</p><pre className="rounded-xl p-4 bg-muted text-sm overflow-x-auto whitespace-pre-wrap">
      {example}
    </pre>

    {course.id==="web-development"&&<WebPractice key={index} initial={example.trim().startsWith("<")?example:"<h1>Practice workspace</h1>\n<p>Edit this page to explore the lesson.</p>"}/>}
    <details className="rounded-xl border p-3"><summary className="cursor-pointer font-medium">Independent practice</summary><p className="text-sm mt-2">Explain the example in your own words, predict the result, and change one input or condition. Compare the result with your prediction.</p><button className="mt-2 border rounded-lg px-3 py-2 text-sm" onClick={()=>window.dispatchEvent(new CustomEvent("achara:copilot-command",{detail:{text:`Give me one safe, practical exercise for ${title} in ${course.title}. Give acceptance criteria and hints, not the solution. Review my attempt when I submit it.`}}))}>Get a practice challenge</button></details>
    <button className="border rounded-xl p-3"
      onClick={()=>window.dispatchEvent(
        new CustomEvent("achara:copilot-command",{
          detail:{text:"Teach me "+title+
            " in the context of "+course.title+
            ". Explain using my currently selected learning language. "+
            "Keep code and technical identifiers unchanged. "+
            "Give another example and check my understanding."}
        })
      )}>
      Ask Copilot to explain further
    </button>

    <p className="text-xs uppercase tracking-wider text-primary">Challenge · Knowledge check</p><h4 className="font-semibold">{question}</h4>

    {options.map((option,i)=>
      <button key={i}
        className={"w-full text-left border rounded-xl p-3 "+
          (answer===i?"ring-2 ring-primary":"")}
        onClick={()=>{setAnswer(i);setResult("")}}>
        {option}
      </button>
    )}

    <button disabled={answer===null}
      className="bg-primary text-primary-foreground p-3 rounded-xl disabled:opacity-40"
      onClick={assess}>Check answer</button>

    {result&&<p role="status" className="border rounded-xl p-3">
      {result}
    </p>}

    {index<passed&&index+1<course.lessons.length&&
      <button className="block border rounded-xl p-3"
        onClick={()=>select(index+1)}>
        Next lesson
      </button>}

    {passed===course.lessons.length&&
      <p className="font-semibold">
        Guided lessons completed. Keep practising with independent projects!
      </p>}
  </article>
}

