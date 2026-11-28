import { useAudioPriority } from "@/hooks/useAudioPriority";
import { useRef, useCallback, useState } from "react";

/**
 * Procedural lo-fi music generator using Web Audio API.
 * Creates a warm, mellow lo-fi aesthetic with:
 * - Filtered noise for vinyl crackle
 * - Slow chord-like oscillators with detuning
 * - Low-pass filtering for warmth
 * - Subtle tremolo modulation
 */
export const useLofiPlayer = () => {
  const ctxRef = useRef<AudioContext | null>(null);
  useAudioPriority(ctxRef);
  const nodesRef = useRef<{
    sources: OscillatorNode[];
    noise: AudioBufferSourceNode;
    masterGain: GainNode;
  } | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolumeState] = useState(0.15);

  const start = useCallback(() => {
    if (nodesRef.current) return;

    if (!ctxRef.current) {
      ctxRef.current = new AudioContext();
    }
    const ctx = ctxRef.current;
    if (ctx.state === "suspended") ctx.resume();

    const masterGain = ctx.createGain();
    masterGain.gain.value = volume;
    masterGain.connect(ctx.destination);

    // Lo-fi warm filter
    const lopass = ctx.createBiquadFilter();
    lopass.type = "lowpass";
    lopass.frequency.value = 800;
    lopass.Q.value = 2;
    lopass.connect(masterGain);

    // Chord tones (C minor-ish: C3, Eb3, G3, Bb3)
    const freqs = [130.81, 155.56, 196.0, 233.08];
    const sources: OscillatorNode[] = [];

    freqs.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      osc.type = i % 2 === 0 ? "triangle" : "sine";
      osc.frequency.value = freq;
      osc.detune.value = (Math.random() - 0.5) * 15; // slight detune for warmth

      const oscGain = ctx.createGain();
      oscGain.gain.value = 0.08;

      // Tremolo per voice
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.type = "sine";
      lfo.frequency.value = 0.3 + Math.random() * 0.4;
      lfoGain.gain.value = 0.03;
      lfo.connect(lfoGain);
      lfoGain.connect(oscGain.gain);
      lfo.start();

      osc.connect(oscGain);
      oscGain.connect(lopass);
      osc.start();
      sources.push(osc);
    });

    // Vinyl crackle noise
    const bufferSize = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * 0.015;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;

    const crackleFilter = ctx.createBiquadFilter();
    crackleFilter.type = "highpass";
    crackleFilter.frequency.value = 5000;

    const crackleGain = ctx.createGain();
    crackleGain.gain.value = 0.6;

    noise.connect(crackleFilter);
    crackleFilter.connect(crackleGain);
    crackleGain.connect(masterGain);
    noise.start();

    nodesRef.current = { sources, noise, masterGain };
    setIsPlaying(true);
  }, [volume]);

  const stop = useCallback(() => {
    if (nodesRef.current && ctxRef.current) {
      const { masterGain, sources, noise } = nodesRef.current;
      masterGain.gain.exponentialRampToValueAtTime(0.001, ctxRef.current.currentTime + 0.5);
      setTimeout(() => {
        try {
          sources.forEach((s) => s.stop());
          noise.stop();
        } catch { /* Best-effort cleanup; no recovery action is required. */ }
        nodesRef.current = null;
      }, 600);
    }
    setIsPlaying(false);
  }, []);

  const setVolume = useCallback((v: number) => {
    setVolumeState(v);
    if (nodesRef.current) {
      nodesRef.current.masterGain.gain.value = v;
    }
  }, []);

  const toggle = useCallback(() => {
    if (isPlaying) {
      stop();
    } else {
      start();
    }
  }, [isPlaying, start, stop]);

  return { isPlaying, start, stop, toggle, volume, setVolume };
};
