import {supabase} from '@/integrations/supabase/client';
function urlBase64ToUint8Array(base64:string):Uint8Array<ArrayBuffer>{
 const padded=base64+'='.repeat((4-base64.length%4)%4);
 const raw=atob(padded.replace(/-/g,'+').replace(/_/g,'/'));
 const array=new Uint8Array(new ArrayBuffer(raw.length));for(let i=0;i<raw.length;i++)array[i]=raw.charCodeAt(i);return array;
}
export async function enablePushNotifications(){
 if(!('serviceWorker' in navigator)||!('PushManager' in window)||!('Notification' in window))throw Error('This browser does not support Web Push');
 const key=import.meta.env.VITE_VAPID_PUBLIC_KEY;
 if(!key)throw Error('Push notifications need VITE_VAPID_PUBLIC_KEY in .env and backend scheduler deployment');
 if(await Notification.requestPermission()!=='granted')throw Error('Notification permission denied');
 const registration=await navigator.serviceWorker.register('/achara-push-sw.js');
 const subscription=await registration.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:urlBase64ToUint8Array(key)});
 const {data:{user}}=await supabase.auth.getUser();if(!user)throw Error('Sign in to enable reminders');
 const json=subscription.toJSON();
 const {error}=await supabase.from('push_subscriptions').upsert({user_id:user.id,endpoint:json.endpoint!,p256dh:json.keys?.p256dh!,auth:json.keys?.auth!},{onConflict:'user_id,endpoint'});
 if(error)throw Error(error.message);
 return true;
}
export async function disablePushNotifications(){
 if(!('serviceWorker' in navigator))return;
 const {data:{user}}=await supabase.auth.getUser();
 const reg=await navigator.serviceWorker.getRegistration('/achara-push-sw.js');
 const sub=await reg?.pushManager.getSubscription();
 if(sub&&user)await supabase.from('push_subscriptions').delete().eq('user_id',user.id).eq('endpoint',sub.endpoint);
 await sub?.unsubscribe();
}
