export type Chapter={title:string;topics:string[]};
export type Question={topic:string;question:string;answer:string};
export type Lesson={explanation:string;examples:string[];question:string;answer:string;tip:string};
export type Grade={correct:boolean;feedback:string;tip:string;retryQuestion?:string;retryAnswer?:string};
const text=(x:unknown):x is string=>typeof x==='string'&&!!x.trim();
export function json(s:string):unknown{return JSON.parse(s.trim().replace(/^```(?:json)?\s*/i,'').replace(/\s*```$/,''))}
export function chaptersOf(raw:unknown):Chapter[]{if(!Array.isArray(raw)||!raw.length||raw.length>60||!raw.every(x=>x&&text(x.title)&&Array.isArray(x.topics)&&x.topics.length&&x.topics.length<=100&&x.topics.every(text)))throw Error('Could not load a complete chapter outline. Retry.');return raw.map(x=>({title:x.title,topics:[...new Set<string>(x.topics)]}))}
export function lessonOf(raw:unknown):Lesson{const x=raw as Lesson;if(!x||![x.explanation,x.question,x.answer,x.tip].every(text)||!Array.isArray(x.examples)||!x.examples.length||x.examples.length>2||!x.examples.every(text))throw Error('Lesson was incomplete. Retry.');return x}
export function questionsOf(raw:unknown,count:number,topics:string[]):Question[]{if(!Array.isArray(raw)||raw.length!==count||!raw.every(x=>x&&text(x.topic)&&topics.includes(x.topic)&&text(x.question)&&text(x.answer))||new Set(raw.map(x=>x.question.trim().toLowerCase())).size!==count)throw Error('Could not prepare a complete test. Retry.');return raw}
export function gradeOf(raw:unknown,retry:boolean,previous=''):Grade{const x=raw as Grade;if(!x||typeof x.correct!=='boolean'||!text(x.feedback))throw Error('Could not check this answer. Retry.');if(retry&&!x.correct&&(!text(x.retryQuestion)||!text(x.retryAnswer)||x.retryQuestion.trim().toLowerCase()===previous.trim().toLowerCase()))throw Error('Could not prepare a different practice question. Retry.');return {...x,tip:text(x.tip)?x.tip:''}}
