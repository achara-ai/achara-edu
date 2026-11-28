
import {useCallback,useEffect,useRef,useState} from "react";
import {RoomEvent,type Room,type Participant} from "livekit-client";
import {supabase} from "@/integrations/supabase/client";
import {functionError} from "@/lib/speechPreferences";
import {toast} from "sonner";

type ShareMode="host"|"everyone"|"approval";

type Policy={
  isHost:boolean;
  mode:ShareMode;
  whiteboard:boolean;
  status:"pending"|"approved"|"denied"|null;
  requests:{
    user_id:string;
    status:"pending"|"approved";
  }[];
};

export function useMeetingModeration(
  roomId:string,
  room:Room|null,
  participants:Participant[]
){
  const [state,setState]=useState<Policy|null>(null);
  const [avatars,setAvatars]=useState<Record<string,string>>({});
  const [names,setNames]=useState<Record<string,string>>({});
  const [working,setWorking]=useState(false);
  const [error,setError]=useState("");
  const [,refreshPermission]=useState(0);

  const stateRef=useRef<Policy|null>(null);
  const serial=useRef(0);
  const busy=useRef(false);

  const call=useCallback(async(
    action:string,values:Record<string,unknown>={}
  )=>{
    const result=await supabase.functions.invoke(
      "meeting-permissions",{
        body:{roomId,action,...values}
      }
    );

    if(result.error||result.data?.error){
      throw new Error(
        result.data?.error||
        await functionError(result.error,"Meeting settings unavailable")
      );
    }

    return result.data;
  },[roomId]);

  const refresh=useCallback(async()=>{
    if(!room)return;

    const id=++serial.current;

    try{
      const data=await call("get");

      if(id===serial.current){
        stateRef.current=data;
        setState(data);
        setError("");
      }
    }catch(e){
      if(id===serial.current)setError(String(e));
    }
  },[call,room]);

  useEffect(()=>{
    stateRef.current=null;
    setState(null);

    if(!room)return;

    void refresh();

    const timer=setInterval(()=>void refresh(),6000);

    const changed=()=>refreshPermission(n=>n+1);

    room.on(RoomEvent.ParticipantPermissionsChanged,changed);

    return ()=>{
      serial.current++;
      clearInterval(timer);
      room.off(RoomEvent.ParticipantPermissionsChanged,changed);
    };
  },[room,refresh]);

  const participantKey=participants
    .map(p=>p.identity).sort().join(",");

  useEffect(()=>{
    let alive=true;

    if(!room){
      setAvatars({});
      setNames({});
      return;
    }

    async function load(){
      try{
        const data=await call("avatars");

        if(alive){
          setAvatars(data.avatars||{});
          setNames(data.names||{});
        }
      }catch{
        if(alive)setAvatars({});
      }
    }

    void load();

    const timer=setInterval(load,30000);

    return ()=>{
      alive=false;
      clearInterval(timer);
    };
  },[room,call,participantKey]);

  async function run(
    action:string,values:Record<string,unknown>={}
  ){
    if(busy.current)return false;

    busy.current=true;
    setWorking(true);

    try{
      await call(action,values);
      return true;
    }catch(e){
      toast.error(e instanceof Error?e.message:String(e));
      return false;
    }finally{
      await refresh();
      busy.current=false;
      setWorking(false);
    }
  }

  const allowed=!!state&&(
    state.isHost||
    state.mode==="everyone"||
    (state.mode==="approval"&&state.status==="approved")
  );

  const hasGrant=!!room?.localParticipant.permissions
    ?.canPublishSources?.some(
      source=>Number(source)===3||String(source)==="screen_share"
    );

  const ready=allowed&&(state?.isHost||hasGrant);

  return {
    state,stateRef,avatars,names,working,error,
    run,allowed,ready
  };
}

export function HostPermissions({
  moderation,participants
}:{
  moderation:ReturnType<typeof useMeetingModeration>;
  participants:Participant[];
}){
  const {state,working,run,error}=moderation;

  if(!state)return <p className="text-xs text-muted-foreground">
    {error||"Loading room permissions…"}
  </p>;

  if(!state.isHost)return <section className="border rounded-xl p-3">
    <h3 className="font-semibold text-sm">Room permissions</h3>
    <p className="text-sm mt-2">
      Screen sharing: {
        state.mode==="host"?"Host only":
        state.mode==="everyone"?"Everyone":"Host approval required"
      }
    </p>
    <p className="text-sm">
      Whiteboard: {state.whiteboard?"Enabled":"Disabled"}
    </p>
  </section>;

  return <section className="border rounded-xl p-4 space-y-3">
    <h3 className="font-semibold">Host permissions</h3>

    <label className="flex justify-between items-center gap-3">
      <span>Allow shared whiteboard</span>
      <input type="checkbox"
        checked={state.whiteboard}
        disabled={working}
        onChange={e=>void run("set",{
          whiteboard:e.target.checked
        })}/>
    </label>

    <label className="block text-sm">
      Who can share their screen?

      <select
        className="block w-full border bg-background rounded-lg p-2 mt-2"
        value={state.mode}
        disabled={working}
        onChange={e=>{
          const mode=e.target.value;
          if(window.confirm(
            "Changing the sharing mode resets existing guest permissions. Continue?"
          )){
            void run("set",{mode});
          }
        }}>
        <option value="host">Only host</option>
        <option value="everyone">Everyone</option>
        <option value="approval">With host approval</option>
      </select>
    </label>

    {state.mode==="approval"&&
      <div className="space-y-2">
        <h4 className="font-medium text-sm">
          Screen-sharing requests
        </h4>

        {state.requests.length===0&&
          <p className="text-xs text-muted-foreground">
            No pending or approved requests.
          </p>}

        {state.requests.map(request=>{
          const person=participants.find(
            p=>p.identity===request.user_id
          );

          return <div key={request.user_id}
            className="border rounded-lg p-3 space-y-2">

            <p className="text-sm">
              {person?.name||"Participant"}
              {" · "}{request.status}
              {!person?" · disconnected":""}
            </p>

            <div className="flex gap-2">
              {request.status==="pending"&&
                <button disabled={working||!person}
                  className="bg-primary text-primary-foreground rounded-lg p-2 text-xs"
                  onClick={()=>void run("decide",{
                    target:request.user_id,
                    status:"approved"
                  })}>
                  Allow
                </button>}

              <button disabled={working}
                className="border rounded-lg p-2 text-xs"
                onClick={()=>void run("decide",{
                  target:request.user_id,
                  status:"denied"
                })}>
                {request.status==="approved"?"Revoke":"Deny"}
              </button>
            </div>
          </div>
        })}
      </div>}

    <p className="text-xs text-muted-foreground">
      Requests refresh automatically. Approval permits the participant
      to share; it never starts their screen capture automatically.
    </p>
  </section>;
}
