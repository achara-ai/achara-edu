// Controlled test for one account only. Does not replace the production dispatcher.
import { createClient } from 'npm:@supabase/supabase-js@2';
import webpush from 'npm:web-push@3.6.7';
const minute = 60_000;
const ist = 330 * minute;
Deno.serve(async (req) => {
  if (req.method !== 'POST') return new Response('Method not allowed', { status: 405 });
  const secret = Deno.env.get('REMINDER_CRON_SECRET');
  if (!secret || req.headers.get('x-cron-secret') !== secret) return new Response('Forbidden', { status: 403 });
  const uid = Deno.env.get('REMINDER_TEST_USER_ID');
  const pub = Deno.env.get('VAPID_PUBLIC_KEY'), priv = Deno.env.get('VAPID_PRIVATE_KEY');
  if (!uid || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(uid) || !pub || !priv) return Response.json({ error: 'Pilot configuration missing' }, { status: 503 });
  try {
    webpush.setVapidDetails('mailto:achara.support@gmail.com', pub, priv);
    const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
    const {data: subs, error: subError} = await sb.from('push_subscriptions').select('endpoint,subscription').eq('user_id', uid);
    if (subError) throw new Error('Could not read subscriptions');
    const eligible = [];
    for (const sub of subs ?? []) {
      if (!sub.endpoint || sub.subscription?.endpoint !== sub.endpoint || !sub.subscription?.keys?.p256dh || !sub.subscription?.keys?.auth) continue;
      const {count, error} = await sb.from('push_subscriptions').select('id', {count:'exact',head:true}).eq('endpoint',sub.endpoint).neq('user_id',uid);
      if (error) throw new Error('Could not verify device ownership');
      if (count === 0) eligible.push(sub);
    }
    if (!eligible.length) return Response.json({delivered:0, reason:'No eligible pilot subscriptions'});
    const now = Math.floor(Date.now()/minute)*minute;
    let delivered=0, failed=0, due=0, duplicates=0;
    for (const offset of [5,0]) {
      // A five-minute reminder can fall on the previous local calendar day.
      const local = new Date(now + offset*minute + ist);
      const day = local.toISOString().slice(0,10);
      const hhmm = local.toISOString().slice(11,16);
      const {data:tasks,error} = await sb.from('tasks').select('id,time,scheduled_date,repeat,completed,recurrence_days,recurrence_end,reminder_enabled').eq('user_id',uid).eq('reminder_enabled',true).lte('scheduled_date',day);
      if (error) throw new Error('Could not read scheduled tasks');
      for (const task of tasks ?? []) {
        if (String(task.time ?? '').slice(0,5) !== hhmm) continue;
        if (task.recurrence_end && task.recurrence_end < day) continue;
        const repeat=task.repeat || 'today';
        if (repeat==='today' && (task.scheduled_date!==day || task.completed)) continue;
        if (repeat==='weekdays' && [0,6].includes(local.getUTCDay())) continue;
        if (repeat==='custom' && !task.recurrence_days?.includes(local.getUTCDay())) continue;
        if (!['today','daily','weekdays','custom'].includes(repeat)) continue;
        const {data: completion,error: completionError}=await sb.from('task_completions').select('task_id').eq('task_id',task.id).eq('user_id',uid).eq('on_date',day).maybeSingle();
        if(completionError) throw new Error('Could not verify task completion');
        if(completion) continue;
        due++;
        const kind=offset===5?'pilot-five-minutes':'pilot-on-time';
        const {error: claimError}=await sb.from('notification_deliveries').insert({user_id:uid,task_id:task.id,scheduled_for:new Date(now).toISOString(),kind});
        if(claimError){if(claimError.code==='23505'){duplicates++;continue;}throw new Error('Could not reserve delivery');}
        for(const sub of eligible){
          try {
            // Deliberately omit private task names on shared devices during the pilot.
            await webpush.sendNotification({endpoint:sub.endpoint,keys:sub.subscription.keys},JSON.stringify({title:'ĀCHĀRA test reminder',body:offset===5?'Your scheduled routine starts in 5 minutes.':'Your scheduled routine starts now.',url:'/routines',tag:`pilot-${task.id}-${kind}-${day}`}),{TTL:120});
            delivered++;
          } catch (err) {
            failed++;
            const status=(err as {statusCode?:number})?.statusCode;
            if(status===404||status===410) await sb.from('push_subscriptions').delete().eq('user_id',uid).eq('endpoint',sub.endpoint);
          }
        }
      }
    }
    return Response.json({due,delivered,failed,duplicates});
  } catch (err) {
    console.error('Reminder pilot failed', err instanceof Error?err.message:'Unknown error');
    return Response.json({error:'Reminder pilot failed; check function logs'}, {status:500});
  }
});
