// Lightweight WebAudio sound effects, gated by the "Sound Effects" setting.

export type SoundEffect =
  | "sessionStart"
  | "sessionStop"
  | "sessionComplete"
  | "micOn"
  | "micOff"
  | "notesReady"
  | "taskComplete" | "generationStart" | "taskAdded" | "meetingJoin" | "handRaise" | "streak" | "error" | "quizCorrect" | "quizWrong";

const TONES: Record<SoundEffect, { freqs: number[]; duration: number; type: OscillatorType }> = {
  quizCorrect:{
    freqs:[523.25,659.25,783.99],
    duration:.15,
    type:"sine"
  },

  quizWrong:{
    freqs:[155,130],
    duration:.13,
    type:"triangle"
  },

  generationStart:{freqs:[440,660],duration:.09,type:"sine"},
  taskAdded:{freqs:[587,784],duration:.12,type:"sine"},
  meetingJoin:{freqs:[440,523],duration:.13,type:"sine"},
  handRaise:{freqs:[784],duration:.12,type:"sine"},
  streak:{freqs:[523,659,784,1047],duration:.15,type:"triangle"},
  error:{freqs:[440,349],duration:.13,type:"sine"},
  sessionStart: { freqs: [523.25, 659.25, 783.99], duration: 0.16, type: "sine" },
  sessionStop: { freqs: [659.25, 493.88], duration: 0.18, type: "sine" },
  sessionComplete: { freqs: [523.25, 659.25, 783.99, 1046.5], duration: 0.18, type: "triangle" },
  micOn: { freqs: [880], duration: 0.12, type: "sine" },
  micOff: { freqs: [587.33], duration: 0.12, type: "sine" },
  notesReady: { freqs: [659.25, 830.61, 987.77], duration: 0.13, type: "sine" },
  taskComplete: { freqs: [659.25, 880], duration: 0.12, type: "sine" },
};

let ctx: AudioContext | null = null;
let speechActive = false;
let speechSession = 0;
const activeOscillators = new Set<OscillatorNode>();

/** Speech has priority: mute/cancel UI cues immediately when TTS begins. */
export const setSpeechActive = (active: boolean) => {
  speechActive = active;
  window.dispatchEvent(new CustomEvent("achara:audio-priority",{detail:active}));
  if (active) {
    for (const oscillator of activeOscillators) {
      try { oscillator.stop(); } catch { /* already stopped */ }
    }
    activeOscillators.clear();
  }
};
export const beginSpeech = () => {
  const id = ++speechSession;
  setSpeechActive(true);
  return id;
};
export const endSpeech = (id: number) => {
  if (id === speechSession) setSpeechActive(false);
};
export const interruptSpeech = () => {
  ++speechSession;
  setSpeechActive(false);
};
export const isSpeechActive = () => speechActive;

export const soundEffectsEnabled = () => {
  try {
    return localStorage.getItem("achara-sound") !== "false";
  } catch {
    return true;
  }
};

export const playSound = async (effect: SoundEffect, force = false) => {
  if (speechActive || (!force && !soundEffectsEnabled()) || Number(localStorage.getItem("achara-sfx-volume")||65)===0) return;
  try {
    const audioWindow = window as Window & { webkitAudioContext?: typeof AudioContext };
    const Ctor = window.AudioContext || audioWindow.webkitAudioContext;
    if (!Ctor) return;
    if (!ctx || ctx.state === "closed") ctx = new Ctor();
    if (ctx.state !== "running") await ctx.resume().catch(() => {});
    if(ctx.state!=="running"||speechActive||(!force&&!soundEffectsEnabled()))return;

    const { freqs, duration, type } = TONES[effect];
    const now = ctx.currentTime;

    freqs.forEach((freq, i) => {
      const start = now + i * duration * 0.75;
      const osc = ctx!.createOscillator();
      const gain = ctx!.createGain();
      osc.type = type;
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(0.28 * Math.max(0,Math.min(1,Number(localStorage.getItem("achara-sfx-volume")||65)/100)), start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
      osc.connect(gain);
      gain.connect(ctx!.destination);
      activeOscillators.add(osc);
      osc.onended = () => { activeOscillators.delete(osc); osc.disconnect(); gain.disconnect(); };
      osc.start(start);
      osc.stop(start + duration + 0.02);
    });
  } catch {
    // audio is a nicety — never break the UI
  }
};

// Unlock audio only after a real user gesture. Never play an unsolicited sound.
if(typeof window!=='undefined'){const unlock=()=>{try{const Ctor=window.AudioContext||(window as Window & {webkitAudioContext?:typeof AudioContext}).webkitAudioContext;if(!Ctor)return;if(!ctx||ctx.state==='closed')ctx=new Ctor();if(ctx.state!=='running')void ctx.resume().catch(()=>{});}catch{}};window.addEventListener('pointerdown',unlock,{passive:true});window.addEventListener('keydown',unlock);}
