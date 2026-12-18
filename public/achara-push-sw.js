self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()));
self.addEventListener('push',event=>{
  let payload={title:'ĀCHĀRA Reminder',body:'You have a study reminder.',url:'/routines'};
  try{const msg=event.data?.json();if(msg&&typeof msg==='object')payload={...payload,...msg};}catch{}
  event.waitUntil(self.registration.showNotification(String(payload.title).slice(0,120),{
    body:String(payload.body).slice(0,300),icon:'/pwa-192x192.png',badge:'/pwa-192x192.png',tag:String(payload.tag||Date.now().toString()),data:{url:typeof payload.url==='string'?payload.url:'/routines'}
  }));
});
self.addEventListener('notificationclick',event=>{
  event.notification.close();
  const path=event.notification.data?.url||'/routines';
  event.waitUntil(clients.matchAll({type:'window',includeUncontrolled:true}).then(async list=>{
    for(const client of list){if('focus' in client){await client.focus();await client.navigate(path);return;}}
    await clients.openWindow(path);
  }));
});
