import "./meeting-layout.css";
import lotusIcon from "@/assets/new-logo.png";
import MeetingBackgrounds,{backgroundPath,type BackgroundChoice} from "./MeetingBackgrounds";
import {
  useMeetingModeration,HostPermissions
} from "./MeetingModeration";

import MeetingSettings from "./MeetingSettings";
import {functionError} from "@/lib/speechPreferences";

import { useCallback, useEffect, useState, useRef } from "react";
import {
  Room,
  LocalVideoTrack,
  RoomEvent,
  Track,
  type Participant,
} from "livekit-client";
import {
  Mic,
  MicOff,
  Video,
  VideoOff,
  MonitorUp,
  MonitorOff,
  PhoneOff,
  Loader2,
  MessageSquare,
  Send, Users, Maximize, Settings, Hand, Smile, PenLine, X, Link2,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import ParticipantTile from "./ParticipantTile";
import { toast } from "sonner";
import {playSound} from "@/lib/soundEffects";
type Stroke = {x1:number;y1:number;x2:number;y2:number;color:string};
const REACTIONS=["👍","👏","🎉","❤️","🙋"];

interface LiveMeetingProps {
  roomId: string;
  roomName: string;
  isHost?:boolean;
  displayName: string;
  onLeave: () => void;
}

export default function LiveMeeting({
  roomId,
  roomName,
  isHost=false,
  displayName,
  onLeave,
}: LiveMeetingProps) {
  const [room, setRoom] = useState<Room | null>(null);
  const connectionName=useRef(displayName);
  const [retry,setRetry]=useState(0);
  const [reconnecting,setReconnecting]=useState(false);
  const [activeSpeaker,setActiveSpeaker]=useState("");
  const [view,setView]=useState<"gallery"|"speaker"|"presentation">("speaker");
  const [settingsOpen,setSettingsOpen]=useState(false);
  const [peopleOpen,setPeopleOpen]=useState(false),[reactionOpen,setReactionOpen]=useState(false);
  const [background,setBackground]=useState<BackgroundChoice>('none'),[effectBusy,setEffectBusy]=useState(false);
  const effectLock=useRef(false);
  const processorRef=useRef<{track:LocalVideoTrack;processor:Awaited<ReturnType<typeof import('@livekit/track-processors')['BackgroundProcessor']>>}|null>(null);
  async function applyBackground(choice:BackgroundChoice){
    if(effectLock.current||!room)return;
    const track=room.localParticipant.getTrackPublication(Track.Source.Camera)?.track;
    if(!(track instanceof LocalVideoTrack)||!room.localParticipant.isCameraEnabled){toast.info('Turn on your camera first.');return;}
    effectLock.current=true;setEffectBusy(true);
    try{
      const old=processorRef.current;
      if(choice==='none'){if(old?.track===track)await old.processor.switchTo({mode:'disabled'});setBackground('none');return;}
      const sdk=await import('@livekit/track-processors');
      if(!sdk.supportsBackgroundProcessors())throw Error('Background effects are not available on this device.');
      const options=choice==='blur'||choice==='strong-blur'?{mode:'background-blur' as const,blurRadius:choice==='blur'?10:22}:{mode:'virtual-background' as const,imagePath:new URL(backgroundPath(choice),window.location.origin).href};
      if(old?.track===track)await old.processor.switchTo(options);
      else{const processor=sdk.BackgroundProcessor(options);await track.setProcessor(processor);processorRef.current={track,processor};}
      setBackground(choice);
    }catch(error){console.warn('Camera effect failed',error);setBackground('none');try{await room.localParticipant.setCameraEnabled(false);setCameraEnabled(false);await track.stopProcessor().catch(()=>{});processorRef.current=null;}catch{}toast.error('Could not apply the effect. Check your camera before turning it on again.');}
    finally{effectLock.current=false;setEffectBusy(false);}
  }
  const [rename,setRename]=useState(roomName);
  const [hostBusy,setHostBusy]=useState(false);
  const hostAction=async(action:'kick'|'mute'|'end'|'delete',identity?:string)=>{
    if(!isHost||!window.confirm(action==='delete'?'Permanently delete this meeting and end the call?':action==='end'?'End meeting for everyone?':`${action==='kick'?'Remove':'Mute'} this participant?`))return;
    setHostBusy(true);
    const {data,error}=await supabase.functions.invoke('meeting-host-action',{body:{roomId,action,identity}});
    setHostBusy(false);
    if(error||!data?.ok){toast.error(await functionError(error,'Host action failed'));return;}
    toast.success(`Host action ${action} completed`);
    if(action==='end'||action==='delete')onLeave();
  };
  const meetingElement=useRef<HTMLDivElement>(null);const lastPoint=useRef<{x:number;y:number}|null>(null);
  const [boardOpen,setBoardOpen]=useState(false),[strokes,setStrokes]=useState<Stroke[]>([]),[color,setColor]=useState('#e879a5'),[raised,setRaised]=useState<Record<string,string>>({}),[reactions,setReactions]=useState<{id:string;text:string}[]>([]);
  const sendSignal=async(data:object)=>{if(!room)return;
      if((data as {kind?:string}).kind==='stroke'&&
        moderation.stateRef.current?.whiteboard!==true)return;try{await room.localParticipant.publishData(new Uint8Array(new TextEncoder().encode(JSON.stringify(data))),{reliable:true,topic:'achara-collab'});}catch{toast.error('Could not send meeting activity');}};
  const addReaction=(text:string)=>{const id=crypto.randomUUID();setReactions(old=>[...old.slice(-5),{id,text}]);setTimeout(()=>setReactions(old=>old.filter(r=>r.id!==id)),3500);};
  const toggleHand=()=>{if(!room)return;const id=room.localParticipant.identity;const up=!raised[id];setRaised(old=>{const n={...old};if(up)n[id]=displayName;else delete n[id];return n});void sendSignal({kind:'hand',up});if(up)playSound('handRaise');};
  const [chatMessages, setChatMessages] = useState<{id:string;sender:string;body:string}[]>([]);
  const [chatText, setChatText] = useState("");
  const [chatOpen, setChatOpen] = useState(false);
  const [analysis, setAnalysis] = useState("");
  const [analyzing, setAnalyzing] = useState(false);
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [connecting, setConnecting] = useState(true);
  const [connectionError, setConnectionError] = useState<string | null>(null);
  const [cameraEnabled, setCameraEnabled] = useState(false);
  const [micEnabled, setMicEnabled] = useState(false);
  const [screenSharing, setScreenSharing] = useState(false);
  const moderation=useMeetingModeration(roomId,room,participants);

  const shareLabel=screenSharing?"Stop sharing":
    !moderation.state?"Sharing settings loading":
    moderation.state.isHost?"Share screen":
    moderation.state.mode==="host"?"Host-only sharing":
    moderation.state.mode==="approval"&&
      moderation.state.status==="pending"?"Waiting for approval":
    moderation.state.mode==="approval"&&
      moderation.state.status!=="approved"?"Request permission":
    moderation.ready?"Share screen":"Enable sharing";

  useEffect(()=>{
    if(moderation.state?.whiteboard!==true){
      setBoardOpen(false);
      lastPoint.current=null;
    }
  },[moderation.state?.whiteboard]);

  useEffect(()=>{
    if(room&&moderation.state&&!moderation.allowed&&
      room.localParticipant.isScreenShareEnabled){

      void room.localParticipant.setScreenShareEnabled(false)
        .then(()=>setScreenSharing(false))
        .catch(()=>toast.error("Unable to stop screen sharing"));
    }
  },[room,moderation.allowed,moderation.state]);



  const refreshParticipants = useCallback((activeRoom: Room) => {
    setScreenSharing(activeRoom.localParticipant.isScreenShareEnabled);
    setParticipants([
      activeRoom.localParticipant,
      ...Array.from(activeRoom.remoteParticipants.values()),
    ]);
  }, []);

  useEffect(() => {
    let activeRoom: Room | null = null;
    let cancelled = false;

    const connect = async () => {
      setConnectionError(null);
      setConnecting(true);
      setReconnecting(false);
      try {
        // Request a secure, authenticated LiveKit access token.
        const { data, error } = await supabase.functions.invoke(
          "livekit-token",
          {
            body: {
              roomId,
              displayName:connectionName.current,
            },
          }
        );

        if (error) {
          // Supabase FunctionsHttpError carries an HTTP response; a fetch/network
          // failure has no HTTP response and usually means deployment, CORS or connectivity.
          const context = (error as { context?: unknown }).context;
          if (context instanceof Response) {
            let detail = "";
            try {
              const body = await context.clone().json() as { error?: string; message?: string };
              detail = body.error || body.message || "";
            } catch { /* non-JSON error response */ }
            console.error("Meeting request failed",context.status,detail);
            throw new Error(context.status===401?"Your session expired. Sign in again.":context.status===403?"You do not have access to this meeting.":"Unable to join the class. Please reconnect.");
          }
          console.error("Meeting connection request failed",error);
          throw new Error("Unable to reach the meeting. Check your connection and reconnect.");
        }

        if (!data?.token || !data?.serverUrl) {
          throw new Error(
            "Unable to connect to the class. Please reconnect."
          );
        }

        if (cancelled) return;

        activeRoom = new Room({
          adaptiveStream: {pauseVideoInBackground:false},
          dynacast: true,
        });

        const updateParticipants = () => {
          if (!cancelled && activeRoom) {
            refreshParticipants(activeRoom);
          }
        };

        // LiveKit data packets provide ephemeral meeting chat. No server-side chat history.
        activeRoom.on(RoomEvent.DataReceived, (payload, participant, _kind, topic) => {
          if(topic==='achara-collab'&&participant){try{const d=JSON.parse(new TextDecoder().decode(payload));const id=participant.identity;const name=participant.name||'Participant';if(d.kind==='hand'&&typeof d.up==='boolean')setRaised(old=>{const next={...old};if(d.up)next[id]=name;else delete next[id];return next});if(d.kind==='reaction'&&REACTIONS.includes(d.emoji))addReaction(`${name} ${d.emoji}`);if(d.kind==='stroke'&&moderation.stateRef.current?.whiteboard===true&&[d.x1,d.y1,d.x2,d.y2].every(v=>typeof v==='number'&&Number.isFinite(v)&&v>=0&&v<=1)&&['#e879a5','#ffffff','#60a5fa','#4ade80'].includes(d.color))setStrokes(old=>[...old.slice(-2999),{x1:d.x1,y1:d.y1,x2:d.x2,y2:d.y2,color:d.color}]);}catch{/* ignore malformed packets */}return;}
          if (topic !== "achara-chat") return;
          try {
            const parsed = JSON.parse(new TextDecoder().decode(payload)) as {body?:string};
            if (typeof parsed.body !== "string") return;
            setChatMessages(previous => [...previous.slice(-99), {
              id: crypto.randomUUID(), sender: participant?.name || "Participant", body: parsed.body.slice(0,1000)
            }]);
          } catch { /* ignore invalid data packets */ }
        });

        activeRoom.on(RoomEvent.Reconnecting,()=>{
          if(!cancelled)setReconnecting(true);
        });

        activeRoom.on(RoomEvent.Reconnected,()=>{
          if(cancelled||!activeRoom)return;

          setReconnecting(false);
          refreshParticipants(activeRoom);

          setMicEnabled(
            activeRoom.localParticipant.isMicrophoneEnabled
          );

          setCameraEnabled(
            activeRoom.localParticipant.isCameraEnabled
          );
        });

        activeRoom.on(RoomEvent.ActiveSpeakersChanged,people=>{
          if(!cancelled){
            setActiveSpeaker(people[0]?.identity||"");
          }
        });

        activeRoom.on(RoomEvent.TrackMuted,updateParticipants);
        activeRoom.on(RoomEvent.TrackUnmuted,updateParticipants);

        // Keep the participant list synchronized with LiveKit.
        activeRoom
          .on(RoomEvent.ParticipantConnected, updateParticipants)
          .on(RoomEvent.ParticipantNameChanged, updateParticipants)
          .on(RoomEvent.TrackPublished, updateParticipants)
          .on(RoomEvent.TrackUnpublished, updateParticipants)
          .on(RoomEvent.ParticipantDisconnected, updateParticipants)
          .on(RoomEvent.TrackSubscribed, updateParticipants)
          .on(RoomEvent.TrackUnsubscribed, updateParticipants)
          .on(RoomEvent.LocalTrackPublished, updateParticipants)
          .on(RoomEvent.LocalTrackUnpublished, updateParticipants)
          .on(RoomEvent.Disconnected, () => {
            if (!cancelled) {
              setRoom(null);
              setReconnecting(false);
              setConnectionError(
                "Meeting disconnected or ended. You may reconnect if the room is still active."
              );
            }
          });

        await activeRoom.connect(data.serverUrl, data.token);
        playSound("meetingJoin");
        window.dispatchEvent(new Event("achara:meeting-join"));

        if (cancelled) {
          await activeRoom.disconnect();
          return;
        }

        setRoom(activeRoom);
        refreshParticipants(activeRoom);


        if(!cancelled){
          setCameraEnabled(false);setBackground('none');processorRef.current=null;
          setMicEnabled(false);
          setScreenSharing(false);
        }

        if (!cancelled) {
          refreshParticipants(activeRoom);
        }
      } catch (error) {
        console.error("LiveKit connection failed:", error);

        if (activeRoom) {
          await activeRoom.disconnect().catch((disconnectError) => {
            console.error(
              "LiveKit cleanup failed:",
              disconnectError
            );
          });
        }

        if (!cancelled) {
          const message = error instanceof Error ? error.message : "Could not connect to the meeting";
          setConnectionError(message);
          toast.error(message);
        }
      } finally {
        if (!cancelled) {
          setConnecting(false);
        }
      }
    };

    void connect();

    return () => {
      cancelled = true;

      if (activeRoom) {
        void activeRoom.disconnect();
      }
    };
  }, [roomId, retry, refreshParticipants]);

  // Microphone control.
  const toggleMic = async () => {
    if (!room) return;

    try {
      const next = !micEnabled;

      await room.localParticipant.setMicrophoneEnabled(next);
      setMicEnabled(next);
    } catch (error) {
      console.error("Microphone toggle failed:", error);
      toast.error("Could not change microphone settings");
    }
  };

  // Camera control.
  const toggleCamera = async () => {
    if (!room) return;

    try {
      if(effectLock.current)return;
      const next = !cameraEnabled;
      await room.localParticipant.setCameraEnabled(next);
      setCameraEnabled(next);
      if(!next){setBackground('none');const old=processorRef.current;if(old){await old.track.stopProcessor().catch(()=>{});processorRef.current=null;}}
    } catch (error) {
      console.error("Camera toggle failed:", error);
      toast.error("Could not change camera settings");
    }
  };

  // Screen-sharing control.
  const toggleScreenShare = async () => {
    if (!room) return;

    try {

      const alreadySharing=
        room.localParticipant.isScreenShareEnabled;

      if(!alreadySharing){
        const policy=moderation.state;

        if(!policy){
          toast.error("Meeting permissions are not available");
          return;
        }

        if(!policy.isHost&&policy.mode==="host"){
          toast.error("Only the host can share their screen");
          return;
        }

        if(!policy.isHost&&policy.mode==="approval"&&
          policy.status!=="approved"){

          if(policy.status==="pending"){
            toast.info("Waiting for host approval");
            return;
          }

          if(await moderation.run("request")){
            toast.success("Sharing request sent to the host");
          }

          return;
        }

        if(!moderation.ready){
          if(await moderation.run("prepare")){
            toast.success("Sharing enabled. Select Share screen again.");
          }

          return;
        }
      }

      const next = !alreadySharing;


      await room.localParticipant.setScreenShareEnabled(next);
      setScreenSharing(next);
    } catch (error) {
      console.error("Screen sharing failed:", error);
      toast.error("Screen sharing was unavailable or cancelled");
    }
  };

  const analyzeChat = async () => {
    if (chatMessages.length < 2) return toast.error("Need at least two chat messages");
    // Explicit opt-in. The participant chooses when to share the current chat with Gemini.
    setAnalyzing(true);
    try {
      const {data,error} = await supabase.functions.invoke("analyze-meeting", {
        body:{roomId,messages:chatMessages.map(({sender,body}) => ({sender,body}))}
      });
      if(error || !data?.summary) throw new Error("Unable to analyze chat");
      setAnalysis(data.summary);
    } catch(error) { toast.error(error instanceof Error ? error.message : "AI analysis failed"); }
    finally { setAnalyzing(false); }
  };

  const sendChat = async () => {
    const body = chatText.trim().slice(0,1000);
    if (!room || !body) return;
    try {
      const payload = new TextEncoder().encode(JSON.stringify({body}));
      await room.localParticipant.publishData(new Uint8Array(payload), { reliable:true, topic:"achara-chat" });
      setChatMessages(previous => [...previous.slice(-99), {
        id:crypto.randomUUID(), sender:`${displayName} (you)`, body
      }]);
      setChatText("");
    } catch { toast.error("Unable to send message"); }
  };

  // Leave the meeting and release local media resources.
  const leaveMeeting = async () => {
    if (room) {
      await room.disconnect();
      setRoom(null);
    }

    onLeave();
  };

  // Show connection status.
  if (connecting) {
    return (
      <div className="glass-card rounded-2xl p-10 flex flex-col items-center gap-3">
        <Loader2 className="w-7 h-7 animate-spin text-primary" />
        <p className="text-sm text-muted-foreground">
          Connecting to your meeting…
        </p>
      </div>
    );
  }

  // Show an error state if the connection failed.
  if (!room) {
    return (
      <div className="glass-card rounded-2xl p-8 text-center space-y-3">
        <p className="text-sm text-muted-foreground">
          Unable to connect to the video meeting.
        </p>
        <button className="border rounded-xl px-4 py-2"
          onClick={()=>setRetry(n=>n+1)}>
          Reconnect
        </button>
        {connectionError && <p role="alert" className="mt-3 max-w-xl text-center text-xs text-muted-foreground break-words">{connectionError}</p>}

        <button
          onClick={onLeave}
          className="px-4 py-2 rounded-full lotus-gradient text-primary-foreground text-sm"
        >
          Back to meetings
        </button>
      </div>
    );
  }

  return (
    <div ref={meetingElement} className="achara-meeting-room fixed inset-0 z-[100] bg-background p-3 flex flex-col gap-2 overflow-hidden">
      <header className="flex items-center gap-2 flex-wrap shrink-0">
        <img src={lotusIcon} alt="ĀCHĀRA" className="w-8 h-8 object-contain"/><div className="flex-1 min-w-0">
          <h2 className="font-semibold truncate">{roomName}</h2>
          <p className="text-xs text-muted-foreground">
            {reconnecting?"Reconnecting…":"Connected"}
            {" · "}{participants.length} participants
          </p>
        </div>

        <select aria-label="Participant viewing mode"
          className="border rounded-lg p-2 text-sm bg-background"
          value={view}
          onChange={e=>setView(e.target.value as "gallery"|"speaker"|"presentation")}>
          <option value="gallery">Gallery view</option>
          <option value="speaker">Speaker view</option>
          <option value="presentation">Presentation view</option>
        </select>

        <button className="border rounded-lg px-3 py-2 text-sm"
          onClick={()=>{setSettingsOpen(v=>!v);setPeopleOpen(false);setChatOpen(false)}} title="Meeting settings" aria-label="Meeting settings">
          <Settings className="w-4 h-4 inline"/>
          {!!moderation.state?.requests.filter(
            r=>r.status==="pending"
          ).length&&
            <span className="ml-1 rounded-full bg-primary text-primary-foreground px-2">
              {moderation.state.requests.filter(
                r=>r.status==="pending"
              ).length}
            </span>}
        </button>

        <button className="border rounded-lg px-3 py-2 text-sm"
          onClick={async()=>{
            try{
              await navigator.clipboard.writeText(location.href);
              toast.success("Invite link copied");
            }catch{toast.error("Unable to copy invite")}
          }}>
          <Link2 className="w-4 h-4 inline"/> Invite
        </button>
        <button className="border rounded-lg p-2" aria-label="Fullscreen" title="Fullscreen" onClick={async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await meetingElement.current?.requestFullscreen()}catch{toast.error("Fullscreen is unavailable on this device")}}}><Maximize className="w-4 h-4"/></button>
      </header>

      {reconnecting&&
        <div role="status" className="text-xs border rounded-lg p-2">
          Connection interrupted. Reconnecting…
        </div>}

      {Object.values(raised).length>0&&<p className="text-sm text-primary">Hands raised: {Object.values(raised).join(', ')}</p>}
      <div aria-live="polite" className="flex flex-wrap gap-2">{reactions.map(r=><span key={r.id} className="bg-muted rounded-lg p-2 text-sm">{r.text}</span>)}</div>
      <div className={'achara-meeting-stage '+((peopleOpen||chatOpen||settingsOpen)?'has-side':'')}>
        <div className={`achara-meeting-videos ${view==='gallery'?'gallery':'speaker'} ${participants.length===1?'single':''} ${boardOpen?'board-active':''}`} style={{'--film-count':Math.max(1,participants.length-1),'--gallery-columns':Math.max(1,Math.min(3,Math.ceil(Math.sqrt(participants.length)))),'--gallery-rows':Math.max(1,Math.ceil(participants.length/Math.min(3,Math.ceil(Math.sqrt(participants.length))||1)))} as React.CSSProperties}>
        {participants.map(participant=>{const featured=participant.identity===(participants.find(p=>p.getTrackPublication(Track.Source.ScreenShare)?.track)?.identity||(view==='presentation'?undefined:participants.find(p=>p.identity===activeSpeaker)?.identity)||participants[0]?.identity);return <div key={participant.identity} className={'achara-meeting-cell '+(featured?'featured':'')}><ParticipantTile participant={participant} avatarUrl={moderation.avatars[participant.identity]} displayName={moderation.names[participant.identity]} isLocal={participant.identity===room.localParticipant.identity}/></div>})}
        </div>
        {boardOpen&&moderation.state?.whiteboard&&<div className="achara-meeting-board glass-card rounded-xl p-3 space-y-2"><p className="text-xs text-muted-foreground">Live shared board · strokes are exchanged while connected; earlier strokes are not synced to late joiners.</p><div className="flex gap-2">{['#e879a5','#ffffff','#60a5fa','#4ade80'].map(c=><button key={c} aria-label={'Pen '+c} style={{background:c}} className={'rounded-full w-8 h-8 '+(c===color?'ring-2 ring-primary':'')} onClick={()=>setColor(c)}/>)}<button className="border rounded p-1 text-sm" onClick={()=>{if(confirm('Clear your local view? This does not clear other participants’ boards.'))setStrokes([])}}>Clear local</button></div><svg viewBox="0 0 800 440" className="w-full rounded-xl bg-slate-950 touch-none" onPointerDown={e=>{const r=e.currentTarget.getBoundingClientRect();lastPoint.current={x:(e.clientX-r.left)/r.width,y:(e.clientY-r.top)/r.height};e.currentTarget.setPointerCapture(e.pointerId)}} onPointerMove={e=>{if(!lastPoint.current)return;const r=e.currentTarget.getBoundingClientRect();const next={x:Math.max(0,Math.min(1,(e.clientX-r.left)/r.width)),y:Math.max(0,Math.min(1,(e.clientY-r.top)/r.height))};if(Math.hypot(next.x-lastPoint.current.x,next.y-lastPoint.current.y)<.006)return;const stroke={x1:lastPoint.current.x,y1:lastPoint.current.y,x2:next.x,y2:next.y,color};lastPoint.current=next;setStrokes(old=>[...old.slice(-2999),stroke]);void sendSignal({kind:'stroke',...stroke})}} onPointerUp={()=>lastPoint.current=null} onPointerCancel={()=>lastPoint.current=null}>{strokes.map((s,i)=><line key={i} x1={s.x1*800} y1={s.y1*440} x2={s.x2*800} y2={s.y2*440} stroke={s.color} strokeWidth="3" strokeLinecap="round"/>)}</svg></div>}
      </div>
      <div className="achara-call-toolbar">
        <button onClick={toggleMic} aria-label={micEnabled?'Mute microphone':'Enable microphone'} title="Microphone" className={!micEnabled?'inactive':''}>{micEnabled?<Mic/>:<MicOff/>}<span>Mic</span></button>
        <button disabled={effectBusy} onClick={toggleCamera} aria-label={cameraEnabled?'Turn camera off':'Turn camera on'} title="Camera" className={!cameraEnabled?'inactive':''}>{cameraEnabled?<Video/>:<VideoOff/>}<span>Camera</span></button>
        <button disabled={moderation.working} onClick={toggleScreenShare} aria-label={shareLabel} title={shareLabel} className={screenSharing?'selected':''}>{screenSharing?<MonitorOff/>:<MonitorUp/>}<span>Share</span></button>
        <button onClick={()=>{setPeopleOpen(v=>!v);setChatOpen(false);setSettingsOpen(false)}} aria-label="Participants" title="Participants" className={peopleOpen?'selected':''}><Users/><span>People</span></button>
        <button onClick={()=>{setChatOpen(v=>!v);setPeopleOpen(false);setSettingsOpen(false)}} aria-label="Chat" title="Chat" className={chatOpen?'selected':''}><MessageSquare/><span>Chat</span></button>
        <button onClick={toggleHand} aria-label="Raise or lower hand" title="Raise hand" className={raised[room.localParticipant.identity]?'selected':''}><Hand/><span>Hand</span></button>
        <button disabled={!moderation.state?.whiteboard} onClick={()=>setBoardOpen(v=>!v)} aria-label="Whiteboard" title={moderation.state?.whiteboard?'Whiteboard':'Whiteboard unavailable'} className={boardOpen?'selected':''}><PenLine/><span>Board</span></button>
        <div className="relative"><button onClick={()=>setReactionOpen(v=>!v)} aria-label="Reactions" title="Reactions"><Smile/><span>React</span></button>{reactionOpen&&<div className="absolute bottom-full left-1/2 -translate-x-1/2 z-30 flex bg-card border rounded-xl p-1">{REACTIONS.map(emoji=><button key={emoji} onClick={()=>{addReaction(displayName+' '+emoji);void sendSignal({kind:'reaction',emoji});setReactionOpen(false)}} aria-label={'React '+emoji}>{emoji}</button>)}</div>}</div>
        <button className="end" onClick={leaveMeeting} title="Leave meeting" aria-label="Leave meeting"><PhoneOff/><span>Leave</span></button>
      </div>
      {peopleOpen&&<section className="achara-meeting-side bg-background border rounded-xl p-4 space-y-3" aria-label="Participants"><div className="flex justify-between items-center"><h3 className="font-semibold">Participants ({participants.length})</h3><button onClick={()=>setPeopleOpen(false)} aria-label="Close participants"><X className="w-4"/></button></div>{participants.map(p=><p className="text-sm" key={p.identity}>{moderation.names[p.identity]||p.name||'Participant'}{p.identity===room.localParticipant.identity?' (You)':''}{raised[p.identity]?' ✋':''}</p>)}{isHost && <details className="border rounded-xl p-2 shrink-0 max-h-[35vh] overflow-y-auto" aria-label="Host controls">
        <summary className="cursor-pointer text-sm font-medium">
          Host controls
        </summary>
        <div className="flex flex-wrap items-center gap-2"><input aria-label="Meeting name" className="rounded-lg bg-background border px-3 py-2 text-sm flex-1" value={rename} onChange={e=>setRename(e.target.value.slice(0,100))}/>
        <button className="rounded-lg border px-3 py-2 text-sm" onClick={async()=>{if(!rename.trim())return;const{error}=await supabase.from('study_rooms').update({name:rename.trim()}).eq('id',roomId);if(error)toast.error('Unable to rename meeting');else toast.success('Meeting title updated');}}>Rename</button></div>
        <div className="space-y-2">{participants.filter(p=>p.identity!==room?.localParticipant.identity).map(p=><div key={p.identity} className="flex flex-wrap items-center justify-between gap-2 text-sm"><span>{p.name||p.identity}</span><div className="flex gap-2"><button disabled={hostBusy} className="border rounded-lg p-2" onClick={()=>void hostAction('mute',p.identity)}>Mute</button><button disabled={hostBusy} className="border rounded-lg p-2" onClick={()=>void hostAction('kick',p.identity)}>Remove</button></div></div>)}</div>
        <button disabled={hostBusy} className="rounded-lg bg-red-600 text-white px-3 py-2 text-sm" onClick={()=>void hostAction('end')}>End for everyone</button>
        <button disabled={hostBusy} className="border border-red-500 rounded-lg px-3 py-2 text-sm text-red-500" onClick={()=>void hostAction("delete")}>Delete meeting</button>
      </details>}</section>}
      {chatOpen && <section className="achara-meeting-side bg-background border rounded-xl p-4 space-y-3" aria-label="Meeting chat">
        <div className="flex items-center justify-between gap-2"><h3 className="font-medium">Meeting chat</h3>
          <button className="text-xs border rounded-lg p-2"
            onClick={()=>setChatOpen(false)}>Close</button>
          <button type="button" onClick={() => void analyzeChat()} disabled={analyzing || chatMessages.length < 2}
            className="rounded-lg bg-primary px-3 py-2 text-xs text-primary-foreground disabled:opacity-50">
            {analyzing ? "Analyzing…" : "AI study recap"}
          </button>
        </div>
        <p className="text-xs text-muted-foreground">AI recap uses visible chat messages only when you request it. It does not record or transcribe calls.</p>
        {analysis && <div className="rounded-xl border border-border bg-muted/40 p-3 text-sm whitespace-pre-wrap">{analysis}</div>}
        <p className="text-xs text-muted-foreground">Messages are delivered to connected participants only and are not saved.</p>
        <div className="max-h-64 overflow-y-auto space-y-2" aria-live="polite">
          {chatMessages.length === 0 && <p className="text-sm text-muted-foreground">No messages yet</p>}
          {chatMessages.map(message => <div key={message.id} className="rounded-lg bg-muted p-2 text-sm">
            <strong className="text-xs">{message.sender}</strong><p className="break-words">{message.body}</p>
          </div>)}
        </div>
        <form onSubmit={e => { e.preventDefault(); void sendChat(); }} className="flex gap-2">
          <input value={chatText} maxLength={1000} onChange={e => setChatText(e.target.value)}
            aria-label="Chat message" placeholder="Message participants" className="min-w-0 flex-1 rounded-xl bg-muted p-2 text-foreground" />
          <button type="submit" disabled={!chatText.trim()} aria-label="Send message" className="rounded-xl bg-primary p-2 text-primary-foreground disabled:opacity-50"><Send /></button>
        </form>
      </section>}
      {settingsOpen&&
        <MeetingSettings room={room}
          onClose={()=>setSettingsOpen(false)}>
          <MeetingBackgrounds value={background} cameraEnabled={cameraEnabled} busy={effectBusy} onChange={v=>void applyBackground(v)}/>
          <HostPermissions moderation={moderation}
            participants={participants}/>
        </MeetingSettings>}

    </div>
  );
}
