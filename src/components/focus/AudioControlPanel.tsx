import { Headphones, TreePine, Volume2, VolumeX, Radio } from "lucide-react";
import { cn } from "@/lib/utils";
import { AmbientSound } from "@/hooks/useAmbientSounds";

interface AudioControlPanelProps {
  beats?: {
    isPlaying: boolean;
    start: (p?: "focus" | "deepFocus" | "relaxation") => void;
    stop: () => void;
    volume: number;
    setVolume: (v: number) => void;
    preset: string;
    changePreset: (p: "focus" | "deepFocus" | "relaxation") => void;
    presets: Record<string, { label: string }>;
  };
  ambient: {
    activeSound: AmbientSound;
    toggle: (type: Exclude<AmbientSound, "none">) => void;
    stop: () => void;
    volume: number;
    setVolume: (v: number) => void;
    sounds: Record<string, { label: string; emoji: string }>;
  };
  lofi?: {
    isPlaying: boolean;
    toggle: () => void;
    volume: number;
    setVolume: (v: number) => void;
  };
}

const AudioControlPanel = ({ beats, ambient, lofi }: AudioControlPanelProps) => {
  return (
    <div className="w-full max-w-2xl glass-card rounded-2xl p-4 space-y-4">
      {/* Binaural Beats */}
      {beats && (
        <>
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm font-medium text-foreground flex items-center gap-2">
                <Headphones className="w-4 h-4 text-primary" /> Binaural Beats
              </span>
              <button
                onClick={() => (beats.isPlaying ? beats.stop() : beats.start())}
                className={cn(
                  "text-xs px-3 py-1 rounded-full transition-all",
                  beats.isPlaying
                    ? "bg-destructive/10 text-destructive"
                    : "lotus-gradient text-primary-foreground"
                )}
              >
                {beats.isPlaying ? "Stop" : "Play"}
              </button>
            </div>
            <div className="flex gap-2 mb-3">
              {(Object.entries(beats.presets) as [string, { label: string }][]).map(([key, val]) => (
                <button
                  key={key}
                  onClick={() => beats.changePreset(key as "focus" | "deepFocus" | "relaxation")}
                  className={cn(
                    "flex-1 text-xs py-1.5 rounded-lg transition-all",
                    beats.preset === key
                      ? "lotus-gradient text-primary-foreground"
                      : "bg-muted text-muted-foreground hover:text-foreground"
                  )}
                >
                  {key === "deepFocus" ? "Deep" : key.charAt(0).toUpperCase() + key.slice(1)}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2">
              <VolumeX className="w-3.5 h-3.5 text-muted-foreground" />
              <input
                type="range" min="0" max="0.4" step="0.01" value={beats.volume}
                onChange={(e) => beats.setVolume(parseFloat(e.target.value))}
                className="flex-1 h-1.5 rounded-full appearance-none bg-muted accent-primary"
              />
              <Volume2 className="w-3.5 h-3.5 text-muted-foreground" />
            </div>
          </div>

          <div className="border-t border-border" />
        </>
      )}

      {/* Lo-fi Music */}
      {lofi && (
        <>
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm font-medium text-foreground flex items-center gap-2">
                <Radio className="w-4 h-4 text-primary" /> Lo-fi Beats
              </span>
              <button
                onClick={lofi.toggle}
                className={cn(
                  "text-xs px-3 py-1 rounded-full transition-all",
                  lofi.isPlaying
                    ? "bg-destructive/10 text-destructive"
                    : "lotus-gradient text-primary-foreground"
                )}
              >
                {lofi.isPlaying ? "Stop" : "Play"}
              </button>
            </div>
            {lofi.isPlaying && (
              <div className="flex items-center gap-2">
                <VolumeX className="w-3.5 h-3.5 text-muted-foreground" />
                <input
                  type="range" min="0" max="0.4" step="0.01" value={lofi.volume}
                  onChange={(e) => lofi.setVolume(parseFloat(e.target.value))}
                  className="flex-1 h-1.5 rounded-full appearance-none bg-muted accent-primary"
                />
                <Volume2 className="w-3.5 h-3.5 text-muted-foreground" />
              </div>
            )}
          </div>
          <div className="border-t border-border" />
        </>
      )}

      {/* Ambient Sounds */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <span className="text-sm font-medium text-foreground flex items-center gap-2">
            <TreePine className="w-4 h-4 text-primary" /> Ambient Sounds
          </span>
          {ambient.activeSound !== "none" && (
            <button
              onClick={() => ambient.stop()}
              className="text-xs px-3 py-1 rounded-full bg-destructive/10 text-destructive"
            >
              Stop
            </button>
          )}
        </div>
        <div className="grid grid-cols-5 gap-1.5 mb-3">
          {(Object.entries(ambient.sounds) as [string, { label: string; emoji: string }][]).map(
            ([key, val]) => (
              <button
                key={key}
                onClick={() => ambient.toggle(key as Exclude<AmbientSound, "none">)}
                className={cn(
                  "text-xs py-2 rounded-lg transition-all flex flex-col items-center gap-1",
                  ambient.activeSound === key
                    ? "lotus-gradient text-primary-foreground"
                    : "bg-muted text-muted-foreground hover:text-foreground"
                )}
              >
                <span className="text-base">{val.emoji}</span>
                <span className="text-[10px] leading-tight">{val.label}</span>
              </button>
            )
          )}
        </div>
        {ambient.activeSound !== "none" && (
          <div className="flex items-center gap-2">
            <VolumeX className="w-3.5 h-3.5 text-muted-foreground" />
            <input
              type="range" min="0" max="0.4" step="0.01" value={ambient.volume}
              onChange={(e) => ambient.setVolume(parseFloat(e.target.value))}
              className="flex-1 h-1.5 rounded-full appearance-none bg-muted accent-primary"
            />
            <Volume2 className="w-3.5 h-3.5 text-muted-foreground" />
          </div>
        )}
      </div>

      <p className="text-[10px] text-muted-foreground text-center">
        {beats ? "🎧 Use headphones for best binaural effect" : "🎧 Headphones make study sounds feel calmer"}
      </p>
    </div>
  );
};

export default AudioControlPanel;
