
import { useEffect, useState } from "react";
import { ArrowLeft, Copy, Loader2 } from "lucide-react";
import { useNavigate, useParams, useLocation } from "react-router-dom";
import MeetingWorkspaceLayout from "@/components/meetings/MeetingWorkspaceLayout";
import { meetingWorkspace } from "@/lib/meetingWorkspace";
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
  const { teacher, mode, meetingsPath, roomPath } = meetingWorkspace(useLocation().pathname);
  const participantLabel = teacher ? "Participant" : "Student";
  const { user } = useAuth();

  const [roomName, setRoomName] = useState(teacher ? "Online class" : "Study room");
  const [isHost,setIsHost] = useState(false);
  const [profileName, setProfileName] = useState("");
  const [meetingName, setMeetingName] = useState("");
  useEffect(() => {
    if (!user) return;
    let active = true;
    void supabase.from("student_profiles").select("username,full_name").eq("user_id", user.id)
      .maybeSingle().then(({data}) => { if (active) {
        const name = data?.username || data?.full_name || user.email?.split("@")[0] || participantLabel;
        setProfileName(name); setMeetingName(name);
      }});
    return () => { active = false; };
  }, [user?.id, participantLabel]);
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
        setRoomId(null);
        setIsHost(false);
        setParticipants([]);

        const { data, error } = await supabase.rpc("join_workspace_room", {
          _workspace: mode,
          _code: code.toUpperCase(),
          _display_name: meetingName.trim() || profileName || participantLabel,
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
        setRoomName(row.room_name ?? (teacher ? "Online class" : "Study room"));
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
  }, [user?.id, code, mode]);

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
        `${window.location.origin}${roomPath(code ?? "")}`
      );
      toast.success("Invite link copied");
    } catch {
      toast.error("Could not copy the invite link");
    }
  };

  const leaveRoom = () => {
    navigate(meetingsPath);
  };

  return (
    <MeetingWorkspaceLayout>
      <SEO
        title={`${teacher ? "Online class" : "Study room"} ${code ?? ""} | Āchāra`}
        description="Live study room with video, audio and screen sharing."
        path={roomPath(code ?? "")}
      />

      <div className="max-w-5xl mx-auto min-h-screen px-4 pt-6 pb-24">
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
              {teacher ? "Teacher Mode · " : ""}{code?.toUpperCase()}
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
              This room isn't available in this mode. Check the invite link or code.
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
                {participants.length === 1 ? (teacher ? "participant" : "student") : (teacher ? "participants" : "students")} in the room directory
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

            <details className="mb-3 border rounded-xl p-2"><summary className="text-xs text-muted-foreground cursor-pointer">Meeting display name</summary><label className="block text-xs text-muted-foreground">Your name
              <input maxLength={80} value={meetingName} onChange={e => setMeetingName(e.target.value)}
                className="mt-1 w-full rounded-xl bg-muted p-2 text-foreground" />
              <span className="mt-1 block">Defaults to your unique profile username. Change it before connecting; reconnect to apply a new name.</span>
            </label></details>
            <LiveMeeting
              roomId={roomId}
              roomName={roomName}
              isHost={isHost}
              displayName={meetingName.trim() || profileName || participantLabel}
              onLeave={leaveRoom}
            />
          </>
        )}

        <p className="text-xs text-muted-foreground text-center mt-4">
          Allow camera and microphone access when your browser asks.
        </p>
      </div>
    </MeetingWorkspaceLayout>
  );
};

export default FocusRoomPage;
