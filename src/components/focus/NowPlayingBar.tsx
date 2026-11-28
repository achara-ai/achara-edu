import { useNavigate } from "react-router-dom";
import { Headphones, Pause, Play, SkipBack, SkipForward } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useStudyAudio } from "@/contexts/StudyAudioContext";

export default function NowPlayingBar(){
  const navigate=useNavigate();
  const {currentId,playing,musicRequested,tracks,playTrack,nextTrack,previousTrack}=useStudyAudio();
  const track=tracks.find(t=>t.id===currentId);
  if(!track)return null;
  return <div className="fixed left-0 right-0 z-40 px-2 sm:px-4 pointer-events-none" style={{bottom:"calc(104px + env(safe-area-inset-bottom, 0px))"}}>
    <div className="pointer-events-auto mx-auto flex max-w-lg items-center gap-1 sm:gap-2 rounded-2xl border border-border bg-background/95 px-2 py-2 shadow-soft backdrop-blur">
      <button onClick={()=>navigate("/focus/music")} className="min-w-0 flex-1 text-left pl-2" aria-label={`Open music library: ${track.title}`}>
        <p className="truncate text-sm font-medium">{track.title}</p>
        <p className="truncate text-xs text-muted-foreground" aria-live="polite">{playing?"Playing":musicRequested?"Waiting for voice / audio":"Paused"}</p>
      </button>
      <Button variant="ghost" size="icon" className="h-9 w-9 shrink-0" aria-label="Previous track" title="Previous track" disabled={tracks.length<2} onClick={()=>void previousTrack()}><SkipBack className="h-4 w-4"/></Button>
      <Button variant="secondary" size="icon" className="h-10 w-10 shrink-0 rounded-full" aria-label={musicRequested?"Pause music":"Resume music"} title={musicRequested?"Pause":"Resume"} onClick={()=>void playTrack(track)}>{musicRequested?<Pause className="h-4 w-4"/>:<Play className="h-4 w-4"/>}</Button>
      <Button variant="ghost" size="icon" className="h-9 w-9 shrink-0" aria-label="Next track" title="Next track" disabled={tracks.length<2} onClick={()=>void nextTrack()}><SkipForward className="h-4 w-4"/></Button>
      <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0" aria-label="Open Study Music" title="Study Music" onClick={()=>navigate("/focus/music")}><Headphones className="h-4 w-4 text-muted-foreground"/></Button>
    </div>
  </div>;
}
