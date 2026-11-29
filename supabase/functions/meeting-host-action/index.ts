import {createClient} from 'npm:@supabase/supabase-js@2';
import {RoomServiceClient} from 'npm:livekit-server-sdk@2';
const allowedOrigins=new Set(['http://localhost:8080','http://127.0.0.1:8080', 'http://localhost:8081', 'http://127.0.0.1:8081','https://achara-edu.netlify.app',...(Deno.env.get('APP_ORIGIN')||'').split(',').map(x=>x.trim()).filter(Boolean)]);
Deno.serve(async req=>{
 const origin=req.headers.get('Origin')||'';
 const h={'Access-Control-Allow-Origin':allowedOrigins.has(origin)?origin:'https://achara-edu.netlify.app','Access-Control-Allow-Headers':'authorization,apikey,x-client-info,content-type,x-supabase-client-platform,x-supabase-client-platform-version,x-supabase-client-runtime,x-supabase-client-runtime-version','Access-Control-Allow-Methods':'POST, OPTIONS','Content-Type':'application/json','Vary':'Origin'};
 const reply=(b:unknown,status=200)=>new Response(JSON.stringify(b),{status,headers:h});
 if(req.method==='OPTIONS')return new Response(null,{status:204,headers:h});
 if(req.method!=='POST'||(origin&&!allowedOrigins.has(origin)))return reply({error:'Request not allowed'},403);
 try{
   const jwt=req.headers.get('Authorization')||'';
   if(!jwt.startsWith('Bearer '))return reply({error:'Sign in required'},401);
   const sb=createClient(Deno.env.get('SUPABASE_URL')!,Deno.env.get('SUPABASE_ANON_KEY')!,{global:{headers:{Authorization:jwt}}});
   const {data:{user},error:authError}=await sb.auth.getUser();if(!user||authError)return reply({error:'Unauthorized'},401);
   const {roomId,action,identity}=await req.json();
   if(typeof roomId!=='string'||!/^[0-9a-f-]{36}$/i.test(roomId))return reply({error:'Invalid room'},400);
   if(!['kick','mute','end','delete'].includes(action))return reply({error:'Unsupported action'},400);
   const {data:room,error:roomError}=await sb.from('study_rooms').select('id,host_id,is_active').eq('id',roomId).eq('host_id',user.id).maybeSingle();
   if(roomError||!room||(!room.is_active&&action!=='delete'))return reply({error:'Only the active room host may perform this action'},403);
   if(action!=='end'&&action!=='delete'&&(typeof identity!=='string'||identity.length>150||identity===user.id))return reply({error:'Invalid participant'},400);
   const url=Deno.env.get('LIVEKIT_URL')!,key=Deno.env.get('LIVEKIT_API_KEY')!,secret=Deno.env.get('LIVEKIT_API_SECRET')!;
   if(!url||!key||!secret)return reply({error:'LiveKit is not configured'},503);
   const api=new RoomServiceClient(url.replace(/^wss:/,'https:').replace(/^ws:/,'http:'),key,secret);
   const roomName=`achara-${roomId}`;
   if(action==='kick')await api.removeParticipant(roomName,identity);
   if(action==='mute'){
     const people=await api.listParticipants(roomName);
     const person=people.find(x=>x.identity===identity);
     if(!person)return reply({error:'Participant is no longer connected'},404);
     const tracks=person.tracks.filter(t=>t.type===0&&!t.muted);
     for(const track of tracks)await api.mutePublishedTrack(roomName,identity,track.sid,true);
   }
   if(action==='end'||action==='delete'){
     if(room.is_active){const live=await api.listRooms([roomName]);if(live.length)await api.deleteRoom(roomName);}
     if(action==='delete'){const {data:deleted,error:deleteError}=await sb.from('study_rooms').delete().eq('id',roomId).eq('host_id',user.id).select('id').maybeSingle();if(deleteError||!deleted){
       console.error("Meeting deletion database error",
         deleteError?.code||"no_row_deleted");

       return reply({
         error:deleteError
           ?`Meeting deletion failed (${deleteError.code||"database_error"})`
           :"No meeting was deleted. Check host permissions."
       },500);
     }return reply({ok:true});}
     const {error:dbError}=await sb.from('study_rooms').update({is_active:false}).eq('id',roomId).eq('host_id',user.id);
     if(dbError)return reply({error:'Room closed but database update failed'},500);
   }
   return reply({ok:true});
 }catch(e){console.error('Host action error',e);return reply({error:'Meeting host action failed'},500);}
});
