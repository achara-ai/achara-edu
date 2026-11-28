
import { useEffect, useState } from "react";
import { ArrowLeft, Copy, Loader2 } from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";
import AppLayout from "@/components/layout/AppLayout";
import SEO from "@/components/SEO";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import LiveMeeting from "@/components/meetings/LiveMeeting";

interface RoomMember {
  user_id: string;
  display_name: string;
  last_seen_at: string | null;
}

const FocusRoomPage = () => {
  const { code } = useParams<{ code: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [roomName, setRoomName] = useState("Study room");
  const [isHost,setIsHost] = useState(false);
  const [profileName, setProfileName] = useState("");
  const [meetingName, setMeetingName] = useState("");
  useEffect(() => {
    if (!user) return;
    let active = true;
    void supabase.from("student_profiles").select("username,full_name").eq("user_id", user.id)
      .maybeSingle().then(({data}) => { if (active) {
        const name = data?.username || data?.full_name || user.email?.split("@")[0] || "Student";
        setProfileName(name); setMeetingName(name);
      }});
    return () => { active = false; };
  }, [user?.id]);
  const [roomId, setRoomId] = useState<string | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">(
    "loading"
  );
  const [participants, setParticipants] = useState<
    { user_id: string; display_name: string }[]
  >([]);

  // Join the study room using its invitation code.
  useEffect(() => {
    if (!user || !code) return;

    let cancelled = false;

    const join = async () => {
      try {
        setStatus("loading");

        const { data, error } = await supabase.rpc("join_study_room", {
          _code: code.toUpperCase(),
          _display_name: meetingName.trim() || profileName || "Student",
        });

        if (cancelled) return;

        const row = data?.[0];

        if (error || !row || !row.room_id) {
          console.error("Room joining failed:", error);
          setStatus("error");
          return;
        }

        setRoomId(row.room_id);
        void supabase.from('study_rooms').select('host_id').eq('id',row.room_id).maybeSingle().then(({data})=>{
          if(!cancelled)setIsHost(data?.host_id===user.id);
        });
        setRoomName(row.room_name ?? "Study room");
        setStatus("ready");
      } catch (error) {
        console.error("Room joining error:", error);
        if (!cancelled) setStatus("error");
      }
    };

    join();

    return () => {
      cancelled = true;
    };
  }, [user?.id, code]);

  // Keep the student's presence active and refresh the participant list.
  useEffect(() => {
    if (!roomId || !user || status !== "ready") return;

    let cancelled = false;

    const refresh = async () => {
      const { data, error } = await supabase
        .from("study_room_members")
        .select("user_id, display_name, last_seen_at")
        .eq("room_id", roomId);

      if (cancelled || error) return;

      const members = (data ?? []) as RoomMember[];

      const live = members.filter(
        (member) =>
          member.last_seen_at &&
          Date.now() -
            new Date(member.last_seen_at).getTime() <
            2 * 60 * 1000
      );

      setParticipants(
        live.map((member) => ({
          user_id: member.user_id,
          display_name: member.display_name,
        }))
      );
    };

    const heartbeat = async () => {
      const { error } = await supabase
        .from("study_room_members")
        .update({ last_seen_at: new Date().toISOString() })
        .eq("room_id", roomId)
        .eq("user_id", user.id);

      if (error) {
        console.error("Presence heartbeat failed:", error);
      }

      await refresh();
    };

    void heartbeat();

    const beat = window.setInterval(() => {
      void heartbeat();
    }, 30000);

    const poll = window.setInterval(() => {
      void refresh();
    }, 15000);

    return () => {
      cancelled = true;
      window.clearInterval(beat);
      window.clearInterval(poll);
    };
  }, [roomId, user?.id, status]);

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(
        `${window.location.origin}/focus/meetings/${code}`
      );
      toast.success("Invite link copied");
    } catch {
      toast.error("Could not copy the invite link");
    }
  };

  const leaveRoom = () => {
    navigate("/focus/meetings");
  };

  return (
    <AppLayout>
      <SEO
        title={`Study room ${code ?? ""} | Āchāra`}
        description="Live study room with video, audio and screen sharing."
        path={`/focus/meetings/${code ?? ""}`}
      />

      <div className="min-h-screen px-4 pt-8 pb-24">
        <header className="flex items-center gap-3 mb-4 px-2">
          <button
            onClick={leaveRoom}
            className="p-2.5 rounded-2xl glass-card hover:shadow-lotus transition-all"
            aria-label="Leave room"
          >
            <ArrowLeft className="w-5 h-5 text-muted-foreground" />
          </button>

          <div className="flex-1 min-w-0">
            <h1 className="text-xl font-serif font-semibold text-foreground truncate">
              {roomName}
            </h1>
            <p className="text-xs text-muted-foreground tracking-widest">
              {code?.toUpperCase()}
            </p>
          </div>

          <button
            onClick={copyLink}
            className="p-2.5 rounded-2xl glass-card text-muted-foreground hover:text-primary transition-all"
            aria-label="Copy invite link"
          >
            <Copy className="w-5 h-5" />
          </button>
        </header>

        {status === "loading" && (
          <div className="glass-card rounded-2xl p-10 flex flex-col items-center gap-3 text-muted-foreground">
            <Loader2 className="w-6 h-6 animate-spin" />
            <p className="text-sm">Joining the room…</p>
          </div>
        )}

        {status === "error" && (
          <div className="glass-card rounded-2xl p-8 text-center space-y-3">
            <p className="text-sm text-muted-foreground">
              This room isn't available. Ask for a new invite link or code.
            </p>

            <button
              onClick={leaveRoom}
              className="px-4 py-2 rounded-full lotus-gradient text-primary-foreground text-sm"
            >
              Back to meetings
            </button>
          </div>
        )}

        {status === "ready" && roomId && (
          <>
            <div className="glass-card rounded-2xl px-4 py-3 mb-3 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse shrink-0" />
              <p className="text-sm text-foreground font-medium">
                {participants.length}{" "}
                {participants.length === 1 ? "student" : "students"} in the room
              </p>
            </div>

            {participants.length > 0 && (
              <div className="flex flex-wrap gap-2 mb-3">
                {participants.map((participant) => (
                  <span
                    key={participant.user_id}
                    className="px-3 py-1 rounded-full bg-muted text-xs text-foreground"
                  >
                    {participant.user_id === user?.id
                      ? `${participant.display_name} (you)`
                      : participant.display_name}
                  </span>
                ))}
              </div>
            )}

            <label className="mb-3 block text-xs text-muted-foreground">Your name in this meeting
              <input maxLength={80} value={meetingName} onChange={e => setMeetingName(e.target.value)}
                className="mt-1 w-full rounded-xl bg-muted p-2 text-foreground" />
              <span className="mt-1 block">Defaults to your unique profile username. Change it before connecting; reconnect to apply a new name.</span>
            </label>
            <LiveMeeting
              roomId={roomId}
              roomName={roomName}
              isHost={isHost}
              displayName={meetingName.trim() || profileName || "Student"}
              onLeave={leaveRoom}
            />
          </>
        )}

        <p className="text-xs text-muted-foreground text-center mt-4">
          Allow camera and microphone access when your browser asks.
        </p>
      </div>
    </AppLayout>
  );
};

export default FocusRoomPage;
