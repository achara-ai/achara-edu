import curriculum from "@/components/study/advancedCurriculum.json";
export type StudyLog = {id:string; date:string; subject:string; topic:string; minutes:number; notes:string};
export type PlanTask = {id:string; title:string; subject:string; date:string; done:boolean; kind:"study"|"test"};
export type LearningState = {logs:StudyLog[]; goal:number; reminder:string; track:string; subjects:string[]; tasks:PlanTask[]};
export const day = (d=new Date()) => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
export const uid = () => crypto.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`;
export const initial = ():LearningState => ({logs:[],goal:600,reminder:"",track:"Class 12",subjects:["Physics","Chemistry","Mathematics","Biology"],tasks:[]});
export const key = (owner:string) => `achara-learning-210:${owner}`;
export const changeEvent = "achara:learning-progress";
export function validateLog(v:StudyLog):StudyLog {
 const date=String(v.date);const minutes=Number(v.minutes);
 if(!v.subject.trim() || !Number.isInteger(minutes)||minutes<1||minutes>1440||!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(new Date(date+"T12:00:00").getTime())||day(new Date(date+"T12:00:00"))!==date||date>day())throw Error("Enter a subject, a valid past or current date, and 1–1440 minutes.");
 return {...v,subject:v.subject.trim().slice(0,80),topic:v.topic.trim().slice(0,180),notes:v.notes.slice(0,2000),minutes};
}
export function readLearning(owner:string):LearningState {
 try{
 const d=initial(),s=JSON.parse(localStorage.getItem(key(owner))||"null");
 if(!s||typeof s!=="object")return d;
 return {...d,logs:Array.isArray(s.logs)?s.logs.flatMap((l:StudyLog)=>{try{return [validateLog(l)]}catch{return []}}):[],goal:Number.isInteger(s.goal)&&s.goal>0&&s.goal<=10080?s.goal:d.goal,
 reminder:typeof s.reminder==="string"&&/^\d{2}:\d{2}$/.test(s.reminder)?s.reminder:"",
 track:typeof s.track==="string"?s.track:d.track,subjects:Array.isArray(s.subjects)?s.subjects.filter((v:unknown)=>typeof v==="string").slice(0,30):d.subjects,
 tasks:Array.isArray(s.tasks)?s.tasks.filter((t:PlanTask)=>t&&typeof t.id==="string"&&typeof t.title==="string"&&typeof t.subject==="string"&&typeof t.date==="string"&&(t.kind==="study"||t.kind==="test")):[]};
 }catch{return initial()}
}
export function saveLearning(owner:string,s:LearningState) {localStorage.setItem(key(owner),JSON.stringify(s));window.dispatchEvent(new Event(changeEvent));}
export function weekStats(s:LearningState,now=new Date()){
 const days=Array.from({length:7},(_,i)=>{const d=new Date(now);d.setDate(d.getDate()-6+i);const date=day(d);return {date,minutes:s.logs.filter(l=>l.date===date).reduce((a,l)=>a+l.minutes,0)}});
 return {days,week:days.reduce((a,d)=>a+d.minutes,0),total:s.logs.reduce((a,l)=>a+l.minutes,0)};
}
export function filteredLogs(logs:StudyLog[],query:string,subject:string,from:string,to:string){
 return logs.filter(l=>(!query||`${l.subject} ${l.topic} ${l.notes}`.toLowerCase().includes(query.trim().toLowerCase()))&&(!subject||l.subject===subject)&&(!from||l.date>=from)&&(!to||l.date<=to)).sort((a,b)=>b.date.localeCompare(a.date));
}
export function courseProgress(owner:string,id:string):{passed:number;reviews:Record<string,string>;weak:Record<string,number>}{try{const p=JSON.parse(localStorage.getItem(`achara-advanced-course:${owner}:${id}`)||"null");return {passed:Math.max(0,Math.floor(Number(p?.passed)||0)),reviews:p?.reviews&&typeof p.reviews==="object"?p.reviews:{},weak:p?.weak&&typeof p.weak==="object"?p.weak:{}}}catch{return {passed:0,reviews:{},weak:{}}}}
export function gitaCount(owner:string){try{const s=JSON.parse(localStorage.getItem(`achara-gita-complete-v1:${owner}`)||"null");return Array.isArray(s?.versePassed)?new Set(s.versePassed).size:0}catch{return 0}}
export const courseIds=["python","sql","cybersecurity","web-development"];
export function experience(owner:string,s=readLearning(owner)){const minutes=weekStats(s).total,lessons=courseIds.reduce((n,id)=>n+Math.min(curriculum.find(c=>c.id===id)?.lessons.length??0,courseProgress(owner,id).passed),0),verses=gitaCount(owner);return {minutes,lessons,verses,xp:Math.floor(minutes/10)+lessons*25+verses*5}}
