import { useAudioPriority } from "@/hooks/useAudioPriority";
import { useRef, useCallback, useState } from "react";

type BeatPreset = "focus" | "deepFocus" | "relaxation";

const PRESETS: Record<BeatPreset, { baseFreq: number; beatFreq: number; label: string }> = {
  focus: { baseFreq: 200, beatFreq: 14, label: "Beta (14Hz) – Concentration" },
  deepFocus: { baseFreq: 200, beatFreq: 40, label: "Gamma (40Hz) – Deep Focus" },
  relaxation: { baseFreq: 200, beatFreq: 10, label: "Alpha (10Hz) – Calm Focus" },
};

export const useBinauralBeats = () => {
  const ctxRef = useRef<AudioContext | null>(null);
  useAudioPriority(ctxRef);
  const nodesRef = useRef<{ left: OscillatorNode; right: OscillatorNode; gainL: GainNode; gainR: GainNode } | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [preset, setPreset] = useState<BeatPreset>("focus");
  const [volume, setVolumeState] = useState(0.15);

  const start = useCallback((p?: BeatPreset) => {
    const chosen = p ?? preset;
    const { baseFreq, beatFreq } = PRESETS[chosen];

    // Create or resume context
    if (!ctxRef.current) {
      ctxRef.current = new AudioContext();
    }
    const ctx = ctxRef.current;
    if (ctx.state === "suspended") ctx.resume();

    // Stop existing
    if (nodesRef.current) {
      try {
        nodesRef.current.left.stop();
        nodesRef.current.right.stop();
      } catch { /* Best-effort cleanup; no recovery action is required. */ }
    }

    // Create stereo merger
    const merger = ctx.createChannelMerger(2);
    merger.connect(ctx.destination);

    // Left ear
    const oscL = ctx.createOscillator();
    const gainL = ctx.createGain();
    oscL.frequency.value = baseFreq;
    oscL.type = "sine";
    gainL.gain.value = volume;
    oscL.connect(gainL);
    gainL.connect(merger, 0, 0);

    // Right ear (offset by beat frequency)
    const oscR = ctx.createOscillator();
    const gainR = ctx.createGain();
    oscR.frequency.value = baseFreq + beatFreq;
    oscR.type = "sine";
    gainR.gain.value = volume;
    oscR.connect(gainR);
    gainR.connect(merger, 0, 1);

    oscL.start();
    oscR.start();

    nodesRef.current = { left: oscL, right: oscR, gainL, gainR };
    setIsPlaying(true);
  }, [preset, volume]);

  const stop = useCallback(() => {
    if (nodesRef.current) {
      try {
        nodesRef.current.gainL.gain.exponentialRampToValueAtTime(0.001, ctxRef.current!.currentTime + 0.5);
        nodesRef.current.gainR.gain.exponentialRampToValueAtTime(0.001, ctxRef.current!.currentTime + 0.5);
        const stoppedNodes=nodesRef.current;
        nodesRef.current=null;
        setTimeout(() => {
          try {
            stoppedNodes?.left.stop();
            stoppedNodes?.right.stop();
          } catch { /* Best-effort cleanup; no recovery action is required. */ }
        }, 600);
      } catch {
        nodesRef.current = null;
      }
    }
    setIsPlaying(false);
  }, []);

  const setVolume = useCallback((v: number) => {
    setVolumeState(v);
    if (nodesRef.current) {
      nodesRef.current.gainL.gain.value = v;
      nodesRef.current.gainR.gain.value = v;
    }
  }, []);

  const changePreset = useCallback((p: BeatPreset) => {
    setPreset(p);
    if (isPlaying) {
      start(p);
    }
  }, [isPlaying, start]);

  return { isPlaying, start, stop, volume, setVolume, preset, changePreset, presets: PRESETS };
};
