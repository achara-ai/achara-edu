import {supabase} from '@/integrations/supabase/client';
function urlBase64ToUint8Array(base64:string):Uint8Array<ArrayBuffer>{
 const padded=base64+'='.repeat((4-base64.length%4)%4);
 const raw=atob(padded.replace(/-/g,'+').replace(/_/g,'/'));
 const array=new Uint8Array(new ArrayBuffer(raw.length));for(let i=0;i<raw.length;i++)array[i]=raw.charCodeAt(i);return array;
}
const scope = '/push/';
const ownerKey = 'achara-push-owner';
async function removeSubscription(reg: ServiceWorkerRegistration, userId?: string) {
 const sub = await reg.pushManager.getSubscription();
 if (!sub) return;
 if (userId) {
   const {error} = await supabase.from('push_subscriptions').delete().eq('user_id',userId).eq('endpoint',sub.endpoint);
   if(error) throw Error(error.message);
 }
 if (!(await sub.unsubscribe())) throw Error('Could not remove previous subscription');
}
export async function enablePushNotifications(){
 if(!('serviceWorker' in navigator)||!('PushManager' in window)||!('Notification' in window))throw Error('This browser does not support Web Push');
 const key=import.meta.env.VITE_VAPID_PUBLIC_KEY?.trim();
 if(!key)throw Error('Push public key is not configured');
 const {data:{user}}=await supabase.auth.getUser();if(!user)throw Error('Sign in to enable reminders');
 if(await Notification.requestPermission()!=='granted')throw Error('Notification permission denied');
 const expected=urlBase64ToUint8Array(key);
 const registration=await navigator.serviceWorker.register('/achara-push-sw.js',{scope});
 for(const reg of await navigator.serviceWorker.getRegistrations()) {
   if(reg.scope===new URL('/',location.origin).href) {
     await removeSubscription(reg,user.id);
     if(reg.active?.scriptURL===new URL('/achara-push-sw.js',location.origin).href) await reg.unregister();
   }
 }
 let sub=await registration.pushManager.getSubscription();
 const existing=sub?.options.applicationServerKey;
 if(sub && (localStorage.getItem(ownerKey)!==user.id || !existing || new Uint8Array(existing).join(',')!==expected.join(','))) {
   await removeSubscription(registration,user.id);sub=null;
 }
 if(!registration.active) {
   const worker=registration.installing||registration.waiting;
   if(worker) await new Promise<void>((resolve,reject)=>{
     const timer=setTimeout(()=>reject(Error('Push worker activation timed out')),15000);
     const check=()=>{if(worker.state==='activated'){clearTimeout(timer);worker.removeEventListener('statechange',check);resolve();}else if(worker.state==='redundant'){clearTimeout(timer);worker.removeEventListener('statechange',check);reject(Error('Push worker activation failed'));}};
     worker.addEventListener('statechange',check);check();
   });
 }
 sub ||= await registration.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:expected});
 const json=sub.toJSON();
 const {error}=await supabase.from('push_subscriptions').upsert({user_id:user.id,endpoint:json.endpoint!,subscription:{endpoint:json.endpoint!,keys:{p256dh:json.keys?.p256dh!,auth:json.keys?.auth!}}},{onConflict:'user_id,endpoint'});
 if(error){await sub.unsubscribe();throw Error(error.message);}
 localStorage.setItem(ownerKey,user.id);
 return true;
}
export async function disablePushNotifications(){
 if(!('serviceWorker' in navigator))return;
 const {data:{user}}=await supabase.auth.getUser();
 for(const reg of await navigator.serviceWorker.getRegistrations()) {
   if(reg.scope===new URL(scope,location.origin).href || reg.scope===new URL('/',location.origin).href) await removeSubscription(reg,user?.id);
 }
 localStorage.removeItem(ownerKey);
 localStorage.setItem('achara-notifications','false');
}
export async function isolatePushAccount(userId?:string){
 if(!('serviceWorker' in navigator))return;
 if(userId && localStorage.getItem(ownerKey)===userId)return;
 for(const reg of await navigator.serviceWorker.getRegistrations()) {
   if(reg.scope===new URL(scope,location.origin).href || reg.scope===new URL('/',location.origin).href) {
     const sub=await reg.pushManager.getSubscription();
     if(sub)await sub.unsubscribe();
   }
 }
 localStorage.removeItem(ownerKey);
 localStorage.setItem('achara-notifications','false');
}
