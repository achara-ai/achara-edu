import {createClient} from 'npm:@supabase/supabase-js@2';
import webpush from 'npm:web-push@3.6.7';
// Called by authenticated external scheduler once per minute. NEVER deploy with public invocation.
Deno.serve(async req=>{
 // ACHARA_DISPATCH_DIAGNOSTICS
 let stage = 'authentication';
 try {

 if(req.method!=='POST')return new Response('Method not allowed',{status:405});
 const schedulerSecret=Deno.env.get('REMINDER_CRON_SECRET');
 if(!schedulerSecret||req.headers.get('x-cron-secret')!==schedulerSecret)return new Response('Forbidden',{status:403});
 const vapidPublic=Deno.env.get('VAPID_PUBLIC_KEY'),vapidPrivate=Deno.env.get('VAPID_PRIVATE_KEY');
 if(!vapidPublic||!vapidPrivate)return Response.json({error:'VAPID secrets missing'},{status:503});
 stage = 'vapid_initialization';
 
 try {
   webpush.setVapidDetails(
     'mailto:achara.support@gmail.com',
     vapidPublic.trim(),
     vapidPrivate.trim()
   );
 } catch {
   return Response.json({
     error: 'Invalid VAPID configuration',
     publicKeyLength: vapidPublic.trim().length,
     privateKeyLength: vapidPrivate.trim().length,
     publicKeyFormatValid: /^[A-Za-z0-9_-]+$/.test(vapidPublic.trim()),
     privateKeyFormatValid: /^[A-Za-z0-9_-]+$/.test(vapidPrivate.trim())
   }, {status:500});
 }

 stage = 'database_initialization';
 const sb=createClient(Deno.env.get('SUPABASE_URL')!,Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
 const now=new Date(); // Current implementation uses Asia/Kolkata; per-user time zones require schema expansion.
 const local=new Date(now.toLocaleString('en-US',{timeZone:'Asia/Kolkata'}));
 const day=`${local.getFullYear()}-${String(local.getMonth()+1).padStart(2,'0')}-${String(local.getDate()).padStart(2,'0')}`;
 stage = 'task_lookup';
 const {data:tasks,error}=await sb.from('tasks').select('id,user_id,title,time,scheduled_date,repeat,completed,recurrence_days,recurrence_end,reminder_enabled,reminder_minutes_before,category').lte('scheduled_date',day);
 if(error)return Response.json({error:'Could not load scheduled tasks',code:error.code},{status:500});
 stage = 'task_delivery';
 let delivered=0, due=0, failed=0, completionErrors=0, noSubscriptions=0;
 for(const task of tasks||[]){
   if(task.reminder_enabled!==true)continue;
   if(task.recurrence_end&&task.recurrence_end<day)continue;
   if(!task.time||!/^([01]\d|2[0-3]):[0-5]\d/.test(task.time))continue;
   if(task.repeat==='today'&&task.scheduled_date!==day)continue;
   if(task.repeat==='today'&&task.completed)continue;
   if(task.repeat==='custom'&&!task.recurrence_days?.includes(local.getDay()))continue;
   const {data:completion,error:completionError}=await sb.from('task_completions').select('task_id').eq('task_id',task.id).eq('user_id',task.user_id).eq('on_date',day).maybeSingle();
   if(completionError){completionErrors++;console.error("Completion lookup failed",completionError.code);continue;} if(completion)continue;
   if(task.repeat==='weekdays'&&(local.getDay()===0||local.getDay()===6))continue;
   const [hours,minutes]=task.time.split(':').map(Number);
   const target=new Date(local);target.setHours(hours,minutes,0,0);
   for(const offset of [...new Set([Math.max(0,Math.min(1440,task.reminder_minutes_before??5)),0])]){
     const scheduledLocal=new Date(target.getTime()-offset*60000);
     if(local.getTime()<scheduledLocal.getTime()||local.getTime()-scheduledLocal.getTime()>=300000)continue;
     due++; const kind=offset===5?'five-minutes':offset>0?`before-${offset}`:'on-time';
     // The task's reminder key uses the actual UTC instant, avoiding duplicate cron runs.
     const scheduledUtc=new Date(Math.floor((now.getTime()+(scheduledLocal.getTime()-local.getTime()))/60000)*60000).toISOString();
     const {error:duplicate}=await sb.from('notification_deliveries').insert({user_id:task.user_id,task_id:task.id,scheduled_for:scheduledUtc,kind});
     if(duplicate){if(duplicate.code!=='23505')console.error('Reminder audit failed',duplicate.message);continue;}
     const {data:subscriptions,error:subError}=await sb.from('push_subscriptions').select('endpoint,subscription').eq('user_id',task.user_id);
     let successes=0; if(!subscriptions?.length)noSubscriptions++;
     for(const sub of subscriptions||[]){try{
       const {count,error:ownershipError}=await sb.from("push_subscriptions").select("id",{count:"exact",head:true}).eq("endpoint",sub.endpoint).neq("user_id",task.user_id);
       if(ownershipError||count!==0)continue;
       await webpush.sendNotification({endpoint:sub.endpoint,keys:sub.subscription.keys},JSON.stringify({title:offset>0?'Task starting soon':'Time for your task',body:`${task.title} ${offset>0?`starts in ${offset} minutes`:'starts now'}`,url:'/routines',tag:`${task.id}-${kind}-${day}`}));delivered++;successes++;
     }catch(e){failed++;const status=(e as {statusCode?:number}).statusCode;if(status===404||status===410)await sb.from("push_subscriptions").delete().eq("user_id",task.user_id).eq("endpoint",sub.endpoint);console.error("Push delivery failed",status);}}
     if(subError||successes===0)await sb.from("notification_deliveries").delete().eq("user_id",task.user_id).eq("task_id",task.id).eq("scheduled_for",scheduledUtc).eq("kind",kind);
   }
 }
 // Meeting reminders are sent only to host and approved members (not all public users).
 stage = 'meeting_delivery';
 const {data:rooms}=await sb.from('study_rooms').select('id,name,host_id,starts_at,is_active').eq('is_active',true).not('starts_at','is',null)
   .gte('starts_at',new Date(now.getTime()-2*60000).toISOString()).lte('starts_at',new Date(now.getTime()+7*60000).toISOString());
 for(const room of rooms||[]){
   if(!room.starts_at)continue;
   const target=new Date(room.starts_at).getTime();
   for(const offset of [5,0]){
     const reminderTime=target-offset*60000;
     if(Math.abs(now.getTime()-reminderTime)>60000)continue;
     const kind=offset===5?'meeting-soon':'meeting-now';
     const {data:members}=await sb.from('study_room_members').select('user_id').eq('room_id',room.id).eq('status','approved');
     const people=new Set([room.host_id,...(members||[]).map(m=>m.user_id)]);
     for(const id of people){
       const {error:duplicate}=await sb.from('notification_deliveries').insert({user_id:id,task_id:room.id,scheduled_for:new Date(reminderTime).toISOString(),kind});
       if(duplicate)continue;
       const {data:subs}=await sb.from('push_subscriptions').select('endpoint,subscription').eq('user_id',id);
       let successes=0;
       for(const sub of subs||[]){try{
         const {count,error:ownershipError}=await sb.from('push_subscriptions').select('id',{count:'exact',head:true}).eq('endpoint',sub.endpoint).neq('user_id',id);
         if(ownershipError||count!==0)continue;
         await webpush.sendNotification({endpoint:sub.endpoint,keys:sub.subscription.keys},JSON.stringify({title:offset===5?'Meeting starts in 5 minutes':'Your meeting is starting',body:room.name,url:'/focus/meetings',tag:`meeting-${room.id}-${kind}`}));delivered++;successes++;
       }catch(e){failed++;const status=(e as {statusCode?:number}).statusCode;if(status===404||status===410)await sb.from('push_subscriptions').delete().eq('user_id',id).eq('endpoint',sub.endpoint);console.error('Meeting push failed',status);}}
       if(!successes)await sb.from('notification_deliveries').delete().eq('user_id',id).eq('task_id',room.id).eq('scheduled_for',new Date(reminderTime).toISOString()).eq('kind',kind);
     }
   }
 }
 return Response.json({delivered,due,failed,completionErrors,noSubscriptions});

 } catch (error) {
   console.error('Dispatcher failure', stage,
     error instanceof Error ? error.name : 'UnknownError');
   return Response.json({
     error: 'Dispatcher failed',
     stage
   }, {status: 500});
 }
});
