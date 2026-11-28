
import { useEffect, useRef } from "react";
import {
  Track,
  type Participant,
} from "livekit-client";

interface ParticipantTileProps {
  participant: Participant;
  isLocal?: boolean;
  avatarUrl?: string;
  displayName?: string;
}

export default function ParticipantTile({
  participant,
  isLocal = false,
  avatarUrl,
  displayName,
}: ParticipantTileProps) {
  const cameraRef = useRef<HTMLVideoElement>(null);
  const screenRef = useRef<HTMLVideoElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  const screenAudioRef=useRef<HTMLAudioElement>(null);

  // Get the participant's camera and screen-sharing tracks.
  const cameraPublication = participant.getTrackPublication(
    Track.Source.Camera
  );

  const screenPublication = participant.getTrackPublication(
    Track.Source.ScreenShare
  );

  const audioPublication = participant.getTrackPublication(
    Track.Source.Microphone
  );

  const cameraTrack = cameraPublication?.track;
  const screenTrack = screenPublication?.track;
  const audioTrack = audioPublication?.track;
  const screenAudioTrack=participant
    .getTrackPublication(Track.Source.ScreenShareAudio)?.track;

  useEffect(()=>{
    const el=screenAudioRef.current;

    if(!el||!screenAudioTrack||isLocal)return;

    screenAudioTrack.attach(el);

    return ()=>{screenAudioTrack.detach(el);};
  },[screenAudioTrack,isLocal]);

  const hasCamera = Boolean(cameraTrack&&!cameraPublication?.isMuted);
  const hasScreenShare = Boolean(screenTrack);

  const participantName =
    displayName?.trim()||
    participant.name?.trim()||
    "Student";

  const initial = participantName.charAt(0).toUpperCase();

  // Attach camera video.
  useEffect(() => {
    const element = cameraRef.current;

    if (!element || !cameraTrack) return;

    cameraTrack.attach(element);

    return () => {
      cameraTrack.detach(element);
    };
  }, [cameraTrack,hasCamera]);

  // Attach screen-sharing video.
  useEffect(() => {
    const element = screenRef.current;

    if (!element || !screenTrack) return;

    screenTrack.attach(element);

    return () => {
      screenTrack.detach(element);
    };
  }, [screenTrack]);

  // Attach remote participant audio.
  useEffect(() => {
    const element = audioRef.current;

    if (!element || !audioTrack || isLocal) return;

    audioTrack.attach(element);

    return () => {
      audioTrack.detach(element);
    };
  }, [audioTrack, isLocal]);

  return (
    <div className="relative aspect-video overflow-hidden rounded-2xl bg-black">

      {/* Main screen-sharing display */}
      {hasScreenShare && (
        <video
          ref={screenRef}
          autoPlay
          playsInline
          muted
          className="absolute inset-0 h-full w-full object-contain bg-black"
        />
      )}

      {/* Camera display */}
      {hasCamera && (
        <video
          ref={cameraRef}
          autoPlay
          playsInline
          muted={isLocal}
          className={
            hasScreenShare
              ? "absolute bottom-3 right-3 z-10 h-1/3 w-1/3 rounded-xl border-2 border-white/40 object-cover shadow-lg"
              : "absolute inset-0 h-full w-full object-cover"
          }
        />
      )}

      {/* Avatar when no video is available */}
      {!hasCamera && !hasScreenShare && (
        <div className="absolute inset-0 flex items-center justify-center text-white">
          <div className="relative overflow-hidden flex h-24 w-24 items-center justify-center rounded-full bg-white/15 text-xl font-semibold">
            {initial}
            {avatarUrl&&<img
              key={avatarUrl}
              src={avatarUrl}
              alt="Participant profile"
              className="absolute inset-0 w-full h-full object-cover"
              onError={e=>{e.currentTarget.style.display="none";}}
            />}
          </div>
        </div>
      )}

      {/* Screen-share audio */}
      {!isLocal&&<audio ref={screenAudioRef} autoPlay/>}

      {/* Remote audio */}
      {!isLocal && (
        <audio
          ref={audioRef}
          autoPlay
        />
      )}

      {/* Screen-sharing indicator */}
      {hasScreenShare && (
        <div className="absolute top-3 left-3 z-20 rounded-lg bg-primary/90 px-2 py-1 text-xs font-medium text-white">
          Sharing screen
        </div>
      )}

      {/* Participant name */}
      <div className="absolute top-3 right-3 z-20 max-w-[70%] truncate rounded-lg bg-black/75 px-3 py-1 text-sm text-white">
        {participantName}
        {isLocal ? " (You)" : ""}
      </div>
    </div>
  );
}
