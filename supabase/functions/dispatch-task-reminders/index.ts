import {createClient} from 'npm:@supabase/supabase-js@2';
import webpush from 'npm:web-push@3.6.7';
// Called by authenticated external scheduler once per minute. NEVER deploy with public invocation.
Deno.serve(async req=>{
 if(req.method!=='POST')return new Response('Method not allowed',{status:405});
 const schedulerSecret=Deno.env.get('REMINDER_CRON_SECRET');
 if(!schedulerSecret||req.headers.get('x-cron-secret')!==schedulerSecret)return new Response('Forbidden',{status:403});
 const vapidPublic=Deno.env.get('VAPID_PUBLIC_KEY'),vapidPrivate=Deno.env.get('VAPID_PRIVATE_KEY');
 if(!vapidPublic||!vapidPrivate)return Response.json({error:'VAPID secrets missing'},{status:503});
 webpush.setVapidDetails('mailto:achara.support@gmail.com',vapidPublic,vapidPrivate);
 const sb=createClient(Deno.env.get('SUPABASE_URL')!,Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
 const now=new Date(); // Current implementation uses Asia/Kolkata; per-user time zones require schema expansion.
 const local=new Date(now.toLocaleString('en-US',{timeZone:'Asia/Kolkata'}));
 const day=`${local.getFullYear()}-${String(local.getMonth()+1).padStart(2,'0')}-${String(local.getDate()).padStart(2,'0')}`;
 const {data:tasks,error}=await sb.from('tasks').select('id,user_id,title,time,scheduled_date,repeat,completed,recurrence_days,reminder_enabled').lte('scheduled_date',day);
 if(error)return Response.json({error:'Could not load scheduled tasks'},{status:500});
 let delivered=0;
 for(const task of tasks||[]){
   if(task.reminder_enabled===false)continue;
   if(!task.time||!/^([01]\d|2[0-3]):[0-5]\d/.test(task.time))continue;
   if(task.repeat==='today'&&task.scheduled_date!==day)continue;
   if(task.repeat==='today'&&task.completed)continue;
   if(task.repeat==='custom'&&!task.recurrence_days?.includes(local.getDay()))continue;
   const {data:completion}=await sb.from('task_completions').select('task_id').eq('task_id',task.id).eq('on_date',day).maybeSingle();
   if(completion)continue;
   if(task.repeat==='weekdays'&&(local.getDay()===0||local.getDay()===6))continue;
   const [hours,minutes]=task.time.split(':').map(Number);
   const target=new Date(local);target.setHours(hours,minutes,0,0);
   for(const offset of [5,0]){
     const scheduledLocal=new Date(target.getTime()-offset*60000);
     if(Math.abs(local.getTime()-scheduledLocal.getTime())>60000)continue;
     const kind=offset===5?'five-minutes':'on-time';
     // The task's reminder key uses the actual UTC instant, avoiding duplicate cron runs.
     const scheduledUtc=new Date(now.getTime()+(scheduledLocal.getTime()-local.getTime())).toISOString();
     const {error:duplicate}=await sb.from('notification_deliveries').insert({user_id:task.user_id,task_id:task.id,scheduled_for:scheduledUtc,kind});
     if(duplicate){if(duplicate.code!=='23505')console.error('Reminder audit failed',duplicate.message);continue;}
     const {data:subscriptions}=await sb.from('push_subscriptions').select('endpoint,p256dh,auth').eq('user_id',task.user_id);
     for(const sub of subscriptions||[]){try{
       await webpush.sendNotification({endpoint:sub.endpoint,keys:{p256dh:sub.p256dh,auth:sub.auth}},JSON.stringify({title:offset===5?'Task starting soon':'Time for your task',body:`${task.title} ${offset===5?'starts in 5 minutes':'starts now'}`,url:'/routines',tag:`${task.id}-${kind}-${day}`}));delivered++;
     }catch(e){console.error('Push delivery failed',String(e).slice(0,200));}}
   }
 }
 // Meeting reminders are sent only to host and approved members (not all public users).
 const {data:rooms}=await sb.from('study_rooms').select('id,name,host_id,starts_at,is_active').eq('is_active',true).not('starts_at','is',null)
   .gte('starts_at',new Date(now.getTime()-2*60000).toISOString()).lte('starts_at',new Date(now.getTime()+7*60000).toISOString());
 for(const room of rooms||[]){
   if(!room.starts_at)continue;
   const target=new Date(room.starts_at).getTime();
   for(const offset of [5,0]){
     const reminderTime=target-offset*60000;
     if(Math.abs(now.getTime()-reminderTime)>60000)continue;
     const kind=offset===5?'meeting-soon':'meeting-now';
     const {data:members}=await sb.from('study_room_members').select('user_id').eq('room_id',room.id);
     const people=new Set([room.host_id,...(members||[]).map(m=>m.user_id)]);
     for(const id of people){
       const {error:duplicate}=await sb.from('notification_deliveries').insert({user_id:id,task_id:room.id,scheduled_for:new Date(reminderTime).toISOString(),kind});
       if(duplicate)continue;
       const {data:subs}=await sb.from('push_subscriptions').select('endpoint,p256dh,auth').eq('user_id',id);
       for(const sub of subs||[]){try{
         await webpush.sendNotification({endpoint:sub.endpoint,keys:{p256dh:sub.p256dh,auth:sub.auth}},JSON.stringify({title:offset===5?'Meeting starts in 5 minutes':'Your meeting is starting',body:room.name,url:'/focus/meetings',tag:`meeting-${room.id}-${kind}`}));delivered++;
       }catch(e){console.error('Meeting push failed',String(e).slice(0,150));}}
     }
   }
 }
 return Response.json({delivered});
});
