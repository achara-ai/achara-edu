import { ArrowLeft, Check, CloudDownload, Headphones, Loader2, Pause, Play, Waves } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import AppLayout from "@/components/layout/AppLayout";
import SEO from "@/components/SEO";
import AudioControlPanel from "@/components/focus/AudioControlPanel";
import { Button } from "@/components/ui/button";
import { useStudyAudio } from "@/contexts/StudyAudioContext";

const FocusMusicPage = () => {
  const navigate = useNavigate();
  const [volume,setVolume]=useState(()=>{
    const saved=localStorage.getItem("achara-music-volume");
    return saved===null?0.35:Math.max(0,Math.min(1,Number(saved)||0));
  });
  const { tracks, currentId, musicRequested, available, savedOffline, savingId, removingId, checkingTracks, setMusicVolume, playTrack, saveOffline, removeOffline, beats, ambient, lofi } = useStudyAudio();

  return (
    <AppLayout>
      <SEO
        title="Study Music — your focus playlist | Āchāra"
        description="Choose focus music for studying and save tracks for offline listening."
        path="/focus/music"
      />
      <div className="min-h-screen px-6 pt-8 pb-40">
        <header className="mb-8 flex items-center gap-3">
          <Button onClick={() => navigate("/focus")} variant="outline" size="icon" aria-label="Back to Focus">
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-2xl font-serif font-semibold text-foreground">Study Music</h1>
            <p className="text-sm text-muted-foreground">Keeps playing while you study, even on other pages</p>
          </div>
        </header>

        <section className="mb-10" aria-labelledby="playlist-heading">
          <div className="mb-3 flex items-center gap-2">
            <Waves className="h-4 w-4 text-primary" />
            <h2 id="playlist-heading" className="text-sm font-medium uppercase tracking-wider text-muted-foreground">Focus Music</h2>
          </div>
          <label className="block text-sm mb-4">Music volume · {Math.round(volume*100)}%
      <input type="range" min="0" max="1" step="0.01" value={volume}
        className="block w-full accent-primary" onChange={e=>{
          const v=Number(e.target.value);setVolume(v);setMusicVolume(v);
        }}/>
    </label>
    <ul className="divide-y divide-border border-y border-border">
            {tracks.map((track, index) => {
              const isCurrent = currentId === track.id;
              const isAvailable = available.has(track.id);
              return (
                <li key={track.id} className="flex min-h-[76px] items-center gap-3 py-3">
                  <span className="w-6 shrink-0 text-center text-xs tabular-nums text-muted-foreground">{String(index + 1).padStart(2, "0")}</span>
                  <Button
                    onClick={() => void playTrack(track)}
                    variant={isCurrent && musicRequested ? "secondary" : "outline"}
                    size="icon"
                    className="h-10 w-10 shrink-0"
                    aria-label={isCurrent && musicRequested ? `Pause ${track.title}` : `Play ${track.title}`}
                  >
                    {isCurrent && musicRequested ? <Pause /> : <Play />}
                  </Button>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-foreground">{track.title}</p>
                    <p className="text-xs text-muted-foreground">{track.detail}</p>
                  </div>
                  {savedOffline.has(track.id) ? (
                    <Button
                      onClick={() => void removeOffline(track)}
                      disabled={removingId === track.id}
                      variant="ghost"
                      size="sm"
                      className="shrink-0 gap-1 text-secondary-foreground"
                      aria-label={`Remove ${track.title} from offline listening`}
                      title="Tap to remove from offline listening"
                    >
                      {removingId === track.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
                      <span className="hidden sm:inline">Saved</span>
                    </Button>
                  ) : (
                    <Button
                      onClick={() => void saveOffline(track)}
                      disabled={savingId === track.id}
                      variant="ghost"
                      size="icon"
                      aria-label={`Save ${track.title} for offline listening`}
                      title="Save for offline listening"
                    >
                      {savingId === track.id ? <Loader2 className="animate-spin" /> : <CloudDownload />}
                    </Button>
                  )}
                  {!isAvailable && !checkingTracks && <span className="hidden text-xs text-muted-foreground sm:inline">Tap Play to verify</span>}
                </li>
              );
            })}
          </ul>
          {checkingTracks ? (
            <p className="mt-3 flex items-center gap-2 text-xs text-muted-foreground"><Loader2 className="h-3.5 w-3.5 animate-spin" />Checking your music library…</p>
          ) : available.size === 0 ? (
            <p className="mt-3 text-xs text-muted-foreground">Automatic audio check was inconclusive. Tap Play to try a recording directly.</p>
          ) : null}
          {available.size > 0 && (
            <p className="mt-3 text-xs text-muted-foreground">
              Saved tracks are stored on this device. Full-length recordings can use substantial storage. Tap “Saved” to remove a track.
            </p>
          )}
        </section>

        <section className="mb-6" aria-labelledby="calming-heading">
          <div className="mb-3 flex items-center gap-2">
            <Headphones className="h-4 w-4 text-primary" />
            <h2 id="calming-heading" className="text-sm font-medium uppercase tracking-wider text-muted-foreground">Calming Sounds</h2>
          </div>
          <AudioControlPanel beats={beats} ambient={ambient} lofi={lofi} />
        </section>

      </div>
    </AppLayout>
  );
};

export default FocusMusicPage;
