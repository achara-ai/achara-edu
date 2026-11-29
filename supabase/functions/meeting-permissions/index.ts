
import {createClient} from "npm:@supabase/supabase-js@2";
import {
  RoomServiceClient,TrackSource
} from "npm:livekit-server-sdk@2";

const origins=new Set([
  "http://localhost:8080",
  "http://127.0.0.1:8080", "http://localhost:8081", "http://127.0.0.1:8081",
  "https://achara-edu.netlify.app",
  ...(Deno.env.get("APP_ORIGIN")||"")
    .split(",").map(x=>x.trim()).filter(Boolean)
]);

const normalSources=[
  TrackSource.CAMERA,
  TrackSource.MICROPHONE
];

const shareSources=[
  ...normalSources,
  TrackSource.SCREEN_SHARE,
  TrackSource.SCREEN_SHARE_AUDIO
];

Deno.serve(async req=>{
  const origin=req.headers.get("Origin")||"";

  const headers={
    "Access-Control-Allow-Origin":
      origins.has(origin)?origin:"https://achara-edu.netlify.app",
    "Access-Control-Allow-Headers":
      "authorization,apikey,x-client-info,content-type,"+
      "x-supabase-client-platform,x-supabase-client-platform-version,"+
      "x-supabase-client-runtime,x-supabase-client-runtime-version",
    "Access-Control-Allow-Methods":"POST, OPTIONS",
    "Content-Type":"application/json",
    "Vary":"Origin"
  };

  const reply=(data:unknown,status=200)=>
    new Response(JSON.stringify(data),{headers,status});

  if(req.method==="OPTIONS")
    return new Response(null,{headers,status:204});

  if(req.method!=="POST"||(origin&&!origins.has(origin)))
    return reply({error:"Not allowed"},403);

  try{
    const auth=req.headers.get("Authorization")||"";

    if(!auth.startsWith("Bearer "))
      return reply({error:"Sign in required"},401);

    const url=Deno.env.get("SUPABASE_URL")!;
    const anon=Deno.env.get("SUPABASE_ANON_KEY")!;
    const service=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    const sb=createClient(url,anon,{
      global:{headers:{Authorization:auth}},
      auth:{persistSession:false,autoRefreshToken:false}
    });

    const {data:{user},error:authError}=await sb.auth.getUser();

    if(authError||!user)
      return reply({error:"Unauthorized"},401);

    // Service role remains strictly server-side.
    const admin=createClient(url,service,{
      auth:{persistSession:false,autoRefreshToken:false}
    });

    const body=await req.json();
    const {roomId,action}=body;

    if(typeof roomId!=="string"||
      !/^[0-9a-f-]{36}$/i.test(roomId))
      return reply({error:"Invalid room"},400);

    const {data:room,error:roomError}=await admin
      .from("study_rooms")
      .select("id,host_id,is_active")
      .eq("id",roomId).maybeSingle();

    if(roomError||!room?.is_active)
      return reply({error:"Room unavailable"},404);

    const isHost=room.host_id===user.id;

    if(!isHost){
      const {data:member,error}=await admin
        .from("study_room_members")
        .select("user_id")
        .eq("room_id",roomId)
        .eq("user_id",user.id)
        .maybeSingle();

      if(error||!member)
        return reply({error:"Not a room member"},403);
    }

    const livekitUrl=Deno.env.get("LIVEKIT_URL")!;
    const livekitKey=Deno.env.get("LIVEKIT_API_KEY")!;
    const livekitSecret=Deno.env.get("LIVEKIT_API_SECRET")!;

    if(!livekitUrl||!livekitKey||!livekitSecret)
      return reply({error:"Meeting service not configured"},503);

    const api=new RoomServiceClient(
      livekitUrl.replace(/^wss:/,"https:").replace(/^ws:/,"http:"),
      livekitKey,livekitSecret
    );

    const roomName=`achara-${roomId}`;

    async function getPolicy(){
      const {data,error}=await admin
        .from("meeting_permissions")
        .select("*").eq("room_id",roomId).maybeSingle();

      if(error)throw new Error("Permission database unavailable");

      if(data)return data;

      const result=await admin.from("meeting_permissions")
        .upsert({room_id:roomId},{
          onConflict:"room_id",ignoreDuplicates:true
        });

      if(result.error)
        throw new Error("Could not initialize meeting settings");

      const next=await admin.from("meeting_permissions")
        .select("*").eq("room_id",roomId).single();

      if(next.error)throw new Error("Permission settings unavailable");

      return next.data;
    }

    async function requestStatus(epoch:string,id:string){
      const {data,error}=await admin
        .from("meeting_share_requests")
        .select("status,updated_at")
        .eq("room_id",roomId)
        .eq("user_id",id)
        .eq("epoch",epoch)
        .maybeSingle();

      if(error)throw new Error("Could not read share permission");

      return data;
    }

    const policy=await getPolicy();

    async function grant(identity:string,allow:boolean){
      await api.updateParticipant(roomName,identity,{
        permission:{
          canPublish:true,
          canSubscribe:true,
          canPublishData:true,
          canUpdateMetadata:false,
          canPublishSources:allow?shareSources:normalSources
        }
      });
    }

    if(action==="get"){
      const own=await requestStatus(policy.epoch,user.id);

      let requests:unknown[]=[];

      if(isHost){
        const {data,error}=await admin
          .from("meeting_share_requests")
          .select("user_id,status")
          .eq("room_id",roomId)
          .eq("epoch",policy.epoch)
          .in("status",["pending","approved"])
          .limit(100);

        if(error)throw new Error("Could not load sharing requests");

        requests=data||[];
      }

      return reply({
        isHost,
        mode:policy.screen_mode,
        whiteboard:policy.whiteboard_enabled,
        status:own?.status||null,
        requests
      });
    }

    if(action==="avatars"){
      const connected=await api.listParticipants(roomName);
      const ids=connected.map(p=>p.identity).slice(0,100);

      if(!ids.includes(user.id))
        return reply({error:"Join the meeting first"},403);

      const {data:profiles,error}=await admin
        .from("student_profiles")
        .select("user_id,avatar_url,avatar_in_meetings,username")
        .in("user_id",ids);

      if(error)throw new Error("Unable to load meeting avatars");

      const avatars:Record<string,string>={};
      const names:Record<string,string>={};

      const {data:members}=await admin
        .from("study_room_members")
        .select("user_id,display_name")
        .eq("room_id",roomId)
        .in("user_id",ids);

      for(const participant of connected){
        if(!ids.includes(participant.identity))continue;

        const profile=profiles?.find(
          p=>p.user_id===participant.identity
        );

        const member=members?.find(
          m=>m.user_id===participant.identity
        );

        const liveName=String(participant.name||"").trim();

        names[participant.identity]=
          (liveName&&liveName!=="Student"?liveName:
            member?.display_name&&member.display_name!=="Student"
              ?member.display_name:
                profile?.username||"Student")
          .replace(/[<>]/g,"")
          .slice(0,80);
      }

      for(const profile of profiles||[]){
        if(profile.user_id!==user.id&&!profile.avatar_in_meetings)
          continue;

        const path=profile.avatar_url;

        if(typeof path!=="string"||
          !path.startsWith(profile.user_id+"/")||
          path.includes("..")||
          /^https?:/i.test(path))continue;

        const {data}=await admin.storage
          .from("profile-avatars")
          .createSignedUrl(path,300);

        if(data?.signedUrl)
          avatars[profile.user_id]=data.signedUrl;
      }

      return reply({avatars,names});
    }

    // Mutations require an active meeting connection.
    const connected=await api.listParticipants(roomName);

    if(!connected.some(p=>p.identity===user.id))
      return reply({error:"Join the meeting first"},403);

    if(action==="set"){
      if(!isHost)return reply({error:"Host only"},403);

      if(typeof body.whiteboard==="boolean"){
        const {error}=await admin.from("meeting_permissions")
          .update({whiteboard_enabled:body.whiteboard})
          .eq("room_id",roomId);

        if(error)throw new Error("Whiteboard settings not saved");

        return reply({ok:true});
      }

      if(!["host","everyone","approval"].includes(body.mode))
        return reply({error:"Invalid sharing mode"},400);

      // Changing the policy invalidates earlier approvals.
      const epoch=crypto.randomUUID();

      const {data,error}=await admin
        .from("meeting_permissions")
        .update({screen_mode:body.mode,epoch})
        .eq("room_id",roomId)
        .eq("epoch",policy.epoch)
        .select("room_id").maybeSingle();

      if(error||!data)
        return reply({error:"Settings changed. Refresh and retry."},409);

      const results=await Promise.allSettled(
        connected.filter(p=>p.identity!==user.id)
          .map(p=>grant(p.identity,false))
      );

      if(results.some(r=>r.status==="rejected"))
        return reply({
          error:"Policy saved, but some LiveKit permissions could not be refreshed. Rejoin affected participants."
        },502);

      return reply({ok:true});
    }

    if(action==="request"){
      if(isHost||policy.screen_mode!=="approval")
        return reply({error:"Approval is not required in this mode"},400);

      const own=await requestStatus(policy.epoch,user.id);

      if(own?.status==="pending"||own?.status==="approved")
        return reply({ok:true,status:own.status});

      if(own?.status==="denied"&&
        Date.now()-new Date(own.updated_at).getTime()<15000)
        return reply({error:"Please wait before requesting again"},429);

      const {error}=await admin.from("meeting_share_requests")
        .upsert({
          room_id:roomId,
          user_id:user.id,
          epoch:policy.epoch,
          status:"pending",
          updated_at:new Date().toISOString()
        },{onConflict:"room_id,user_id"});

      if(error)throw new Error("Sharing request not saved");

      return reply({ok:true,status:"pending"});
    }

    if(action==="decide"){
      if(!isHost)return reply({error:"Host only"},403);

      if(policy.screen_mode!=="approval")
        return reply({error:"Approval mode is not active"},400);

      if(typeof body.target!=="string"||
        body.target===user.id||
        !["approved","denied"].includes(body.status))
        return reply({error:"Invalid request decision"},400);

      const existing=await requestStatus(policy.epoch,body.target);

      if(!existing)
        return reply({error:"Request no longer exists"},404);

      if(body.status==="approved"&&
        existing.status!=="pending")
        return reply({error:"Request is no longer pending"},409);

      const {error}=await admin.from("meeting_share_requests")
        .update({
          status:body.status,
          updated_at:new Date().toISOString()
        })
        .eq("room_id",roomId)
        .eq("user_id",body.target)
        .eq("epoch",policy.epoch);

      if(error)throw new Error("Decision was not saved");

      if(body.status==="denied"&&
        connected.some(p=>p.identity===body.target)){
        try{
          await grant(body.target,false);
        }catch{
          return reply({
            error:"Permission revoked in settings, but LiveKit update failed. Rejoin the participant."
          },502);
        }
      }

      return reply({ok:true});
    }

    if(action==="prepare"){
      const own=await requestStatus(policy.epoch,user.id);

      const allowed=isHost||
        policy.screen_mode==="everyone"||
        (policy.screen_mode==="approval"&&
          own?.status==="approved");

      if(!allowed)
        return reply({error:"The host has not allowed screen sharing"},403);

      await grant(user.id,true);

      // Recheck after the permission update in case the host
      // changed settings during the operation.
      const latest=await getPolicy();
      const latestRequest=await requestStatus(latest.epoch,user.id);

      if(!isHost&&(
        latest.epoch!==policy.epoch||
        (latest.screen_mode!=="everyone"&&
          !(latest.screen_mode==="approval"&&
            latestRequest?.status==="approved"))
      )){
        await grant(user.id,false);
        return reply({error:"Sharing permission changed"},409);
      }

      return reply({ok:true});
    }

    return reply({error:"Unsupported action"},400);

  }catch(error){
    console.error("Meeting permission operation failed",
      error instanceof Error?error.name:"unknown");

    return reply({
      error:"Meeting permission operation failed. Check server logs."
    },502);
  }
});
