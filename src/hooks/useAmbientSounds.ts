import { useAudioPriority } from "@/hooks/useAudioPriority";
import { useRef, useCallback, useState } from "react";

export type AmbientSound = "rain" | "forest" | "ocean" | "whitenoise" | "cafe" | "none";

const SOUND_CONFIG: Record<Exclude<AmbientSound, "none">, { label: string; emoji: string }> = {
  rain: { label: "Rain", emoji: "🌧️" },
  forest: { label: "Forest", emoji: "🌿" },
  ocean: { label: "Ocean", emoji: "🌊" },
  whitenoise: { label: "White Noise", emoji: "📻" },
  cafe: { label: "Café", emoji: "☕" },
};

const createAmbientNode = (ctx: AudioContext, type: Exclude<AmbientSound, "none">) => {
  const bufferSize = ctx.sampleRate * 2;
  const buffer = ctx.createBuffer(2, bufferSize, ctx.sampleRate);

  for (let ch = 0; ch < 2; ch++) {
    const data = buffer.getChannelData(ch);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
  }

  const source = ctx.createBufferSource();
  source.buffer = buffer;
  source.loop = true;

  const gain = ctx.createGain();
  const filter = ctx.createBiquadFilter();

  switch (type) {
    case "rain":
      filter.type = "bandpass";
      filter.frequency.value = 800;
      filter.Q.value = 0.5;
      break;
    case "forest":
      filter.type = "bandpass";
      filter.frequency.value = 2500;
      filter.Q.value = 0.3;
      break;
    case "ocean":
      filter.type = "lowpass";
      filter.frequency.value = 400;
      filter.Q.value = 0.7;
      break;
    case "whitenoise":
      // Flat white noise — gentle highshelf cut for comfort
      filter.type = "highshelf";
      filter.frequency.value = 8000;
      filter.gain.value = -6;
      break;
    case "cafe":
      // Mid-range murmur with some high-end chatter
      filter.type = "bandpass";
      filter.frequency.value = 1200;
      filter.Q.value = 0.4;
      break;
  }

  source.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);

  return { source, gain, filter };
};

const addOceanModulation = (ctx: AudioContext, gainNode: GainNode, volume: number) => {
  const lfo = ctx.createOscillator();
  const lfoGain = ctx.createGain();
  lfo.type = "sine";
  lfo.frequency.value = 0.15;
  lfoGain.gain.value = volume * 0.4;
  lfo.connect(lfoGain);
  lfoGain.connect(gainNode.gain);
  lfo.start();
  return lfo;
};

const addCafeModulation = (ctx: AudioContext, gainNode: GainNode, volume: number) => {
  // Slow random-ish volume modulation to simulate café chatter rising/falling
  const lfo = ctx.createOscillator();
  const lfoGain = ctx.createGain();
  lfo.type = "sine";
  lfo.frequency.value = 0.08;
  lfoGain.gain.value = volume * 0.3;
  lfo.connect(lfoGain);
  lfoGain.connect(gainNode.gain);
  lfo.start();
  return lfo;
};

export const useAmbientSounds = () => {
  const ctxRef = useRef<AudioContext | null>(null);
  useAudioPriority(ctxRef);
  const nodesRef = useRef<{ source: AudioBufferSourceNode; gain: GainNode; lfo?: OscillatorNode } | null>(null);
  const [activeSound, setActiveSound] = useState<AmbientSound>("none");
  const [volume, setVolumeState] = useState(0.12);

  const start = useCallback((type: Exclude<AmbientSound, "none">) => {
    if (nodesRef.current) {
      try {
        nodesRef.current.source.stop();
        nodesRef.current.lfo?.stop();
      } catch { /* Best-effort cleanup; no recovery action is required. */ }
      nodesRef.current = null;
    }

    if (!ctxRef.current) {
      ctxRef.current = new AudioContext();
    }
    const ctx = ctxRef.current;
    if (ctx.state === "suspended") ctx.resume();

    const { source, gain } = createAmbientNode(ctx, type);
    gain.gain.value = volume;

    let lfo: OscillatorNode | undefined;
    if (type === "ocean") {
      lfo = addOceanModulation(ctx, gain, volume);
    } else if (type === "cafe") {
      lfo = addCafeModulation(ctx, gain, volume);
    }

    source.start();
    nodesRef.current = { source, gain, lfo };
    setActiveSound(type);
  }, [volume]);

  const stop = useCallback(() => {
    if (nodesRef.current) {
      try {
        nodesRef.current.gain.gain.exponentialRampToValueAtTime(
          0.001,
          ctxRef.current!.currentTime + 0.5
        );
        const stoppedNodes=nodesRef.current;
        nodesRef.current=null;
        setTimeout(() => {
          try {
            stoppedNodes?.source.stop();
            stoppedNodes?.lfo?.stop();
          } catch { /* Best-effort cleanup; no recovery action is required. */ }
        }, 600);
      } catch {
        nodesRef.current = null;
      }
    }
    setActiveSound("none");
  }, []);

  const setVolume = useCallback((v: number) => {
    setVolumeState(v);
    if (nodesRef.current) {
      nodesRef.current.gain.gain.value = v;
    }
  }, []);

  const toggle = useCallback((type: Exclude<AmbientSound, "none">) => {
    if (activeSound === type) {
      stop();
    } else {
      start(type);
    }
  }, [activeSound, start, stop]);

  return { activeSound, start, stop, toggle, volume, setVolume, sounds: SOUND_CONFIG };
};
