import {functionError} from "@/lib/speechPreferences";
import { useState, useEffect, useCallback } from "react";
import { ArrowLeft, Video, Plus, LogIn, Copy, Loader2 } from "lucide-react";
import { useNavigate, useLocation } from "react-router-dom";
import MeetingWorkspaceLayout from "@/components/meetings/MeetingWorkspaceLayout";
import { meetingWorkspace } from "@/lib/meetingWorkspace";
import SEO from "@/components/SEO";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

interface Room {
  id: string;
  code: string;
  name: string;
  host_id: string;
  is_active: boolean;
  starts_at?:string|null;
}

interface LiveRoom {
  id: string;
  code: string;
  name: string;
  host_id: string;
  live_count: number;
  created_at: string;
}

const makeCode = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(6)), byte => String(byte % 10)).join("");

const FocusMeetingsPage = () => {
  const navigate = useNavigate();
  const { teacher, mode, meetingsPath, homePath, roomPath } = meetingWorkspace(useLocation().pathname);
  const [loadError, setLoadError] = useState("");
  const participantLabel = teacher ? "Participant" : "Student";
  const { user } = useAuth();
  const [rooms, setRooms] = useState<Room[]>([]);
  const [liveRooms, setLiveRooms] = useState<LiveRoom[]>([]);
  const [name, setName] = useState("");
  const [startAt,setStartAt] = useState('');
  const [visibility, setVisibility] = useState<"public" | "private">("private");
  const [profileName, setProfileName] = useState("");
  useEffect(() => {
    if (!user) return;
    let active = true;
    void supabase.from("student_profiles").select("username,full_name").eq("user_id",user.id)
      .maybeSingle().then(({data}) => { if (active) setProfileName(data?.username || data?.full_name || user.email?.split("@")[0] || participantLabel); });
    return () => { active = false; };
  }, [user, participantLabel]);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [action, setAction] = useState<"new"|"schedule"|"join"|null>(null);

  const loadRooms = useCallback(async () => {
    if (!user) return;
    const [directory, members, mine] = await Promise.all([
      supabase.rpc("list_workspace_rooms", { _workspace: mode }),
      supabase.from("study_room_members").select("room_id").eq("user_id", user.id),
      supabase
        .from("study_rooms")
        .select("id, code, name, host_id, is_active, starts_at")
        .eq("is_active", true)
        .eq("workspace", mode)
        .order("created_at", { ascending: false }),
    ]);
    if (directory.error || members.error || mine.error) {
      console.error("Meeting directory failed",directory.error,members.error,mine.error);
      setLoadError("Could not load classes. Check your connection and retry.");
      setLiveRooms([]); setRooms([]); return;
    }
    setLoadError("");
    const live = ((directory.data as LiveRoom[]) ?? []);
    setLiveRooms(live);
    const memberRoomIds = new Set(((members.data as { room_id: string }[]) ?? []).map((m) => m.room_id));
    const all = ((mine.data as Room[]) ?? []).filter(
      (r) => r.host_id === user.id || memberRoomIds.has(r.id),
    );
    const liveIds = new Set(live.map((r) => r.id));
    setRooms(all);
  }, [user, mode]);

  useEffect(() => {
    loadRooms();
    const interval = setInterval(loadRooms, 20000);
    return () => clearInterval(interval);
  }, [loadRooms]);

  const createRoom = async () => {
    if (!user) return;
    setBusy(true);
    const newCode = makeCode();
    const { data, error } = await supabase
      .from("study_rooms")
      .insert({ code: newCode, name: name.trim() || (teacher ? "Online class" : "Study room"), host_id: user.id, visibility, workspace: mode, starts_at:startAt?new Date(startAt).toISOString():null })
      .select("id, code")
      .single();
    if (error || !data) {
      setBusy(false);
      console.error("Create meeting failed",error);return toast.error("Could not create meeting. Please try again.");
    }
    const {error:membershipError}=await supabase.from("study_room_members").insert({
      room_id: data.id,
      user_id: user.id,
      display_name: profileName || participantLabel,
    });
    setBusy(false);
    if(membershipError){console.warn('Initial room membership could not be saved; join will be retried',membershipError);}
    setName("");
    if(action==='schedule'){setStartAt('');setAction(null);toast.success('Class scheduled');void loadRooms();}else navigate(roomPath(data.code));
  };

  const joinRoom = async (joinCode: string) => {
    const trimmed = joinCode.trim().toUpperCase();
    if (!trimmed) return toast.error("Enter a room code");
    setBusy(true);
    const { error } = await supabase.rpc("join_workspace_room", { _code: trimmed, _workspace: mode, _display_name: profileName || participantLabel });
    setBusy(false);
    if (error) {console.error("Join room failed",error);return toast.error("Could not join. Check the code and try again.");}
    navigate(roomPath(trimmed));
  };

  const calendar=(r:Room)=>{if(!r.starts_at)return toast.error('Set a meeting start time when creating the room');const start=new Date(r.starts_at),end=new Date(start.getTime()+3600000);const fmt=(d:Date)=>d.toISOString().replace(/[-:]/g,'').replace(/\.\d{3}/,'');const url=new URL('https://calendar.google.com/calendar/render');url.search=new URLSearchParams({action:'TEMPLATE',text:r.name,dates:fmt(start)+'/'+fmt(end),details:'Join ĀCHĀRA: '+(teacher ? location.origin : (location.hostname==='localhost'||location.hostname==='127.0.0.1'?'https://achara.edu.netlify.app':location.origin))+roomPath(r.code)}).toString();window.open(url,'_blank','noopener,noreferrer');};
  const deleteMeeting=async(r:Room)=>{if(!window.confirm('Permanently delete '+r.name+'?'))return;const {data,error}=await supabase.functions.invoke('meeting-host-action',{body:{roomId:r.id,action:'delete'}});if(error||!data?.ok)toast.error(data?.error||await functionError(error,'Delete failed'));else {toast.success('Meeting deleted');void loadRooms();}};
  const copyLink = async (roomCode: string) => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}${roomPath(roomCode)}`);
      toast.success("Invite link copied");
    } catch { toast.error("Could not copy the invite link"); }
  };

  return (
    <MeetingWorkspaceLayout>
      <SEO
        title={teacher ? "Teacher Meetings | Āchāra" : "Study Meetings — study together live | Āchāra"}
        description="Create or join a live study room with video, audio and screen sharing."
        path={meetingsPath}
      />
      <div className="achara-meeting-shell min-h-screen px-4 sm:px-6 pt-6 pb-24">
        <header className="flex items-center gap-3 mb-6">
          <button
            onClick={() => navigate(homePath)}
            className="p-2.5 rounded-2xl glass-card hover:shadow-lotus transition-all"
            aria-label={teacher ? "Back to Teacher Workspace" : "Back to Focus"}
          >
            <ArrowLeft className="w-5 h-5 text-muted-foreground" />
          </button>
          <div>
            <h1 className="text-2xl font-serif font-semibold text-foreground">{teacher ? "Online Classes" : "Meetings"}</h1>
            <p className="text-muted-foreground text-sm">{teacher ? "Teach, connect and collaborate" : "Study together on a live call"}</p>
          </div>
        </header>

        {loadError && <p role="alert" className="mb-4 rounded-xl border border-destructive/40 p-3 text-sm text-destructive">{loadError} <button className="underline" onClick={()=>void loadRooms()}>Retry</button></p>}
        <div className="achara-meeting-actions">{([{id:'new',title:'New meeting',description:'Start a class now',Icon:Video},{id:'join',title:'Join meeting',description:'Use an invite code',Icon:LogIn},{id:'schedule',title:'Schedule',description:'Plan a class',Icon:Plus}] as const).map(({id,title,description,Icon})=><button key={id} aria-expanded={action===id} onClick={()=>{setAction(action===id?null:id);if(id==='new')setStartAt('')}}><Icon className="w-6 h-6 text-primary mb-2"/><strong className="block">{title}</strong><span className="text-xs text-muted-foreground">{description}</span></button>)}<button onClick={()=>document.getElementById('my-meeting-rooms')?.scrollIntoView({block:'start'})}><Copy className="w-6 h-6 text-primary mb-2"/><strong className="block">My classes</strong><span className="text-xs text-muted-foreground">Manage your meetings</span></button></div>
        {(action==='new'||action==='schedule')&&        <section className="glass-card rounded-2xl p-4 mb-4 space-y-3">
          <h2 className="text-sm font-medium text-foreground">{action==='schedule'?'Schedule a class':'Create a room'}</h2>
          <label className="block text-sm text-muted-foreground">Meeting visibility
            <select value={visibility} onChange={e => setVisibility(e.target.value as "private"|"public")}
              className="mt-1 w-full rounded-xl bg-muted p-3 text-foreground">
              <option value="private">Private — invite link or six-digit code</option>
              <option value="public">{teacher ? "Public — listed in Teacher Mode" : "Public — listed in Student Mode"}</option>
            </select>
          </label>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={teacher ? "Class name (e.g. Physics lesson)" : "Room name (e.g. Physics revision)"}
            className="w-full bg-muted rounded-xl px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground outline-none focus:ring-2 focus:ring-primary/40"
          />
          {action==='schedule'&&<label className="block text-sm text-muted-foreground">Meeting start time
            <input type="datetime-local" value={startAt} onChange={e=>setStartAt(e.target.value)} className="mt-1 w-full rounded-xl bg-muted p-3 text-foreground" />
          </label>}
          <button
            onClick={createRoom}
            disabled={busy||(action==='schedule'&&!startAt)}
            className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl lotus-gradient text-primary-foreground text-sm font-medium disabled:opacity-50"
          >
            {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
            {action==='schedule'?'Schedule meeting':'Create meeting'}
          </button>
        </section>}

        {action==='join'&&<section className="glass-card rounded-2xl p-4 mb-8 space-y-3">
          <h2 className="text-sm font-medium text-foreground">Join with a code</h2>
          <div className="flex gap-2">
            <input
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="ABC123"
              maxLength={6}
              className="flex-1 bg-muted rounded-xl px-3 py-2 text-sm tracking-widest text-foreground placeholder:text-muted-foreground outline-none focus:ring-2 focus:ring-primary/40"
            />
            <button
              onClick={() => joinRoom(code)}
              disabled={busy}
              className="px-4 rounded-xl bg-muted text-sm text-foreground disabled:opacity-50 flex items-center gap-2"
            >
              <LogIn className="w-4 h-4" /> Join
            </button>
          </div>
        </section>}

        <section>
          <h2 className="text-sm font-medium text-muted-foreground mb-3 uppercase tracking-wider">
            {teacher ? "Public Classes" : "Public Study Rooms"}
          </h2>
          {liveRooms.length === 0 ? (
            <div className="glass-card rounded-2xl p-6 text-center text-sm text-muted-foreground mb-6">
              {loadError ? "Meetings unavailable." : teacher ? "No public classes yet." : "No public rooms yet — create one to start studying together."}
            </div>
          ) : (
            <ul className="space-y-2 mb-6">
              {liveRooms.map((room) => (
                <li key={room.id} className="glass-card rounded-2xl p-3 flex items-center gap-3">
                  <div className="relative w-10 h-10 rounded-xl lotus-gradient flex items-center justify-center shrink-0">
                    <Video className="w-5 h-5 text-primary-foreground" />
                    <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-red-500 animate-pulse" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-foreground truncate">{room.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {room.live_count} {room.live_count === 1 ? (teacher ? "participant" : "student") : (teacher ? "participants" : "students")} currently connected
                    </p>
                  </div>
                  <button
                    onClick={() => navigate(roomPath(room.code))}
                    className="px-3 py-1.5 rounded-full lotus-gradient text-primary-foreground text-xs"
                  >
                    Join
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section id="my-meeting-rooms">
          <h2 className="text-sm font-medium text-muted-foreground mb-3 uppercase tracking-wider">
            My Rooms
          </h2>
          {rooms.length === 0 ? (
            <div className="glass-card rounded-2xl p-6 text-center text-sm text-muted-foreground">
              {loadError ? "Meetings unavailable." : teacher ? "No classes yet — create your first class." : "No rooms yet — create one to study with friends."}
            </div>
          ) : (
            <ul className="space-y-2">
              {rooms.map((room) => (
                <li key={room.id} className="glass-card rounded-2xl p-3 flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl lotus-gradient flex items-center justify-center shrink-0">
                    <Video className="w-5 h-5 text-primary-foreground" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-foreground truncate">{room.name}</p>
                    <p className="text-xs text-muted-foreground tracking-widest">{room.code}</p>
                  </div>
                  {room.starts_at&&<button className="text-xs border rounded p-2" onClick={()=>calendar(room)}>Google Calendar</button>}{room.host_id===user?.id&&<button className="text-xs text-red-500 border rounded p-2" onClick={()=>void deleteMeeting(room)}>Delete</button>}
                  <button
                    onClick={() => copyLink(room.code)}
                    className="p-2 text-muted-foreground hover:text-primary transition-colors"
                    aria-label="Copy invite link"
                  >
                    <Copy className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => navigate(roomPath(room.code))}
                    className="px-3 py-1.5 rounded-full lotus-gradient text-primary-foreground text-xs"
                  >
                    Open
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </MeetingWorkspaceLayout>
  );
};

export default FocusMeetingsPage;
