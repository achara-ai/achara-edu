// Deterministic intent extraction for routine creation. Never rely on AI prose to claim a write.
export type ParsedRoutine = {title:string;time:string|null;date:string;repeat:'today'|'daily'|'weekdays'|'custom';weekdays:number[];recurringWeekdays:boolean};
const weekdays:Record<string,number> = {sunday:0,monday:1,tuesday:2,wednesday:3,thursday:4,friday:5,saturday:6};
const localDate=(d:Date)=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
export function parseRoutineCommand(input:string,now=new Date()):ParsedRoutine | null {
  let text=input.trim().replace(/^(?:please\s+)?(?:add|create|schedule|set|remind me to|make)(?:\s+(?:a|an|my|new))?(?:\s+(?:task|routine|reminder))?\s*(?:to|for|called|named)?\s*/i,'').trim();
  const timeMatch=text.match(/\b(?:at|@)\s*(1[0-2]|0?[1-9])(?::([0-5]\d))?\s*(a\.?m\.?|p\.?m\.?)\b/i) || text.match(/\b(?:at|@)\s*([01]?\d|2[0-3]):([0-5]\d)\b/i);
  let time:string|null=null;
  if(timeMatch){let hours=Number(timeMatch[1]), mins=Number(timeMatch[2]||0);const suffix=(timeMatch[3]||'').toLowerCase();if(suffix){hours=hours%12+(suffix.startsWith('p')?12:0);}time=`${String(hours).padStart(2,'0')}:${String(mins).padStart(2,'0')}`;text=text.replace(timeMatch[0],' ');}
  const tomorrow=/\btomorrow\b/i.test(text), everyDay=/\b(every day|daily|each day)\b/i.test(text), weekdaysOnly=/\b(every weekday|weekdays|on weekdays)\b/i.test(text);
  const recurringWeekdays=/\b(every|each)\b/i.test(text)||/\b(?:mondays|tuesdays|wednesdays|thursdays|fridays|saturdays|sundays)\b/i.test(text);
  const days=Object.entries(weekdays).filter(([name])=>new RegExp(String.raw`\b${name}s?\b`,'i').test(text)).map(([,d])=>d);
  let date=new Date(now);
  if(tomorrow)date.setDate(date.getDate()+1);
  // single weekday command means next matching day, not every week unless 'every/on ...' is used
  if(days.length===1&&!everyDay&&!weekdaysOnly){const delta=(days[0]-date.getDay()+7)%7;date.setDate(date.getDate()+delta);}
  text=text.replace(/\b(today|tomorrow|every day|daily|each day|every weekday|weekdays|on weekdays|every|on|each|monday|tuesday|wednesday|thursday|friday|saturday|sunday|mondays|tuesdays|wednesdays|thursdays|fridays|saturdays|sundays)\b/gi,' ').replace(/\b(?:and|for|at)\s*$/i,'').replace(/[,.]+$/,'').replace(/\s+/g,' ').trim();
  if(!text||text.length>200||!time)return null;
  return {title:text[0].toUpperCase()+text.slice(1),time,date:localDate(date),repeat:everyDay?'daily':weekdaysOnly?'weekdays':(recurringWeekdays||days.length>1)&&days.length?'custom':'today',weekdays:days.length?days:weekdaysOnly?[1,2,3,4,5]:[],recurringWeekdays};
}
export function routinePayloads(task:ParsedRoutine,userId:string){
 // The existing tasks schema already supports recurrence_days, reminder_enabled and custom schedules.
 return [{user_id:userId,title:task.title,time:task.time,repeat:task.repeat,
   recurrence_days:task.repeat==='custom'?task.weekdays:[],
   reminder_enabled:true,reminder_minutes_before:5,
   scheduled_date:task.date,completed:false}];
}
export function isTaskDue(task:{scheduledDate?:string;repeat?:string;recurrenceDays?:number[]},dateKey:string){
 if(!task.scheduledDate||dateKey<task.scheduledDate)return false;
 if(task.repeat==='today'||!task.repeat)return task.scheduledDate===dateKey;
 if(task.repeat==='daily')return true;
 const weekday=new Date(`${dateKey}T12:00:00`).getDay();
 if(task.repeat==='weekdays')return weekday>=1&&weekday<=5;
 if(task.repeat==='custom')return (task.recurrenceDays||[]).includes(weekday);
 return task.scheduledDate===dateKey;
}
