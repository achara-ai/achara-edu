import {functionError} from "@/lib/speechPreferences";
import { useState, useEffect, useCallback } from "react";
import { ArrowLeft, Video, Plus, LogIn, Copy, Loader2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import AppLayout from "@/components/layout/AppLayout";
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
      .maybeSingle().then(({data}) => { if (active) setProfileName(data?.username || data?.full_name || user.email?.split("@")[0] || "Student"); });
    return () => { active = false; };
  }, [user]);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);

  const loadRooms = useCallback(async () => {
    if (!user) return;
    const [directory, members, mine] = await Promise.all([
      supabase.rpc("list_live_rooms"),
      supabase.from("study_room_members").select("room_id").eq("user_id", user.id),
      supabase
        .from("study_rooms")
        .select("id, code, name, host_id, is_active, starts_at")
        .eq("is_active", true)
        .order("created_at", { ascending: false }),
    ]);
    const live = ((directory.data as LiveRoom[]) ?? []);
    setLiveRooms(live);
    const memberRoomIds = new Set(((members.data as { room_id: string }[]) ?? []).map((m) => m.room_id));
    const all = ((mine.data as Room[]) ?? []).filter(
      (r) => r.host_id === user.id || memberRoomIds.has(r.id),
    );
    const liveIds = new Set(live.map((r) => r.id));
    setRooms(all.filter((r) => !liveIds.has(r.id)));
  }, [user]);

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
      .insert({ code: newCode, name: name.trim() || "Study room", host_id: user.id, visibility, starts_at:startAt?new Date(startAt).toISOString():null })
      .select("id, code")
      .single();
    if (error || !data) {
      setBusy(false);
      return toast.error("Could not create room: "+(error?.message||"No room returned"));
    }
    await supabase.from("study_room_members").insert({
      room_id: data.id,
      user_id: user.id,
      display_name: profileName || "Student",
    });
    setBusy(false);
    setName("");
    navigate(`/focus/meetings/${data.code}`);
  };

  const joinRoom = async (joinCode: string) => {
    const trimmed = joinCode.trim().toUpperCase();
    if (!trimmed) return toast.error("Enter a room code");
    setBusy(true);
    const { error } = await supabase.rpc("join_study_room", { _code: trimmed });
    setBusy(false);
    if (error) return toast.error("Could not join room: "+error.message);
    navigate(`/focus/meetings/${trimmed}`);
  };

  const calendar=(r:Room)=>{if(!r.starts_at)return toast.error('Set a meeting start time when creating the room');const start=new Date(r.starts_at),end=new Date(start.getTime()+3600000);const fmt=(d:Date)=>d.toISOString().replace(/[-:]/g,'').replace(/\.\d{3}/,'');const url=new URL('https://calendar.google.com/calendar/render');url.search=new URLSearchParams({action:'TEMPLATE',text:r.name,dates:fmt(start)+'/'+fmt(end),details:'Join ĀCHĀRA: '+(location.hostname==='localhost'||location.hostname==='127.0.0.1'?'https://achara.edu.netlify.app':location.origin)+'/focus/meetings/'+r.code}).toString();window.open(url,'_blank','noopener,noreferrer');};
  const deleteMeeting=async(r:Room)=>{if(!window.confirm('Permanently delete '+r.name+'?'))return;const {data,error}=await supabase.functions.invoke('meeting-host-action',{body:{roomId:r.id,action:'delete'}});if(error||!data?.ok)toast.error(data?.error||await functionError(error,'Delete failed'));else {toast.success('Meeting deleted');void loadRooms();}};
  const copyLink = (roomCode: string) => {
    navigator.clipboard.writeText(`${window.location.origin}/focus/meetings/${roomCode}`);
    toast.success("Invite link copied");
  };

  return (
    <AppLayout>
      <SEO
        title="Study Meetings — study together live | Āchāra"
        description="Create or join a live study room with video, audio and screen sharing."
        path="/focus/meetings"
      />
      <div className="min-h-screen px-6 pt-8 pb-24">
        <header className="flex items-center gap-3 mb-6">
          <button
            onClick={() => navigate("/focus")}
            className="p-2.5 rounded-2xl glass-card hover:shadow-lotus transition-all"
            aria-label="Back to Focus"
          >
            <ArrowLeft className="w-5 h-5 text-muted-foreground" />
          </button>
          <div>
            <h1 className="text-2xl font-serif font-semibold text-foreground">Meetings</h1>
            <p className="text-muted-foreground text-sm">Study together on a live call</p>
          </div>
        </header>

        <section className="glass-card rounded-2xl p-4 mb-4 space-y-3">
          <h2 className="text-sm font-medium text-foreground">Create a room</h2>
          <label className="block text-sm text-muted-foreground">Meeting visibility
            <select value={visibility} onChange={e => setVisibility(e.target.value as "private"|"public")}
              className="mt-1 w-full rounded-xl bg-muted p-3 text-foreground">
              <option value="private">Private — invite link or six-digit code</option>
              <option value="public">Public — listed for all signed-in students</option>
            </select>
          </label>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Room name (e.g. Physics revision)"
            className="w-full bg-muted rounded-xl px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground outline-none focus:ring-2 focus:ring-primary/40"
          />
          <label className="block text-sm text-muted-foreground">Optional meeting start time (reminder 5 minutes before)
            <input type="datetime-local" value={startAt} onChange={e=>setStartAt(e.target.value)} className="mt-1 w-full rounded-xl bg-muted p-3 text-foreground" />
          </label>
          <button
            onClick={createRoom}
            disabled={busy}
            className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl lotus-gradient text-primary-foreground text-sm font-medium disabled:opacity-50"
          >
            {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
            Create meeting
          </button>
        </section>

        <section className="glass-card rounded-2xl p-4 mb-8 space-y-3">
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
        </section>

        <section>
          <h2 className="text-sm font-medium text-muted-foreground mb-3 uppercase tracking-wider">
            Public Study Rooms
          </h2>
          {liveRooms.length === 0 ? (
            <div className="glass-card rounded-2xl p-6 text-center text-sm text-muted-foreground mb-6">
              No public rooms yet — create one to start studying together.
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
                      {room.live_count} {room.live_count === 1 ? "student" : "students"} currently connected
                    </p>
                  </div>
                  <button
                    onClick={() => navigate(`/focus/meetings/${room.code}`)}
                    className="px-3 py-1.5 rounded-full lotus-gradient text-primary-foreground text-xs"
                  >
                    Join
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section>
          <h2 className="text-sm font-medium text-muted-foreground mb-3 uppercase tracking-wider">
            My Rooms
          </h2>
          {rooms.length === 0 ? (
            <div className="glass-card rounded-2xl p-6 text-center text-sm text-muted-foreground">
              No rooms yet — create one to study with friends.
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
                    onClick={() => navigate(`/focus/meetings/${room.code}`)}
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
    </AppLayout>
  );
};

export default FocusMeetingsPage;
