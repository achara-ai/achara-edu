import JSZip from "jszip";
import { supabase } from "@/integrations/supabase/client";

const lines = [
  "Hello! Welcome to आचारा, your voice-first study companion.",
  "Explore science in three dimensions, learn in your own language, and build better study habits.",
  "Ready to begin? Sign in to get started with आचारा!",
];

let running = false;

function wav(buffer) {
  const channels = buffer.numberOfChannels;
  const frames = buffer.length;
  const bytes = new ArrayBuffer(44 + frames * 2);
  const view = new DataView(bytes);
  const tag = (at, s) => { for (let i = 0; i < s.length; i++) view.setUint8(at+i, s.charCodeAt(i)); };
  tag(0, "RIFF"); view.setUint32(4, bytes.byteLength - 8, true);
  tag(8, "WAVE"); tag(12, "fmt "); view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); view.setUint16(22, 1, true);
  view.setUint32(24, buffer.sampleRate, true); view.setUint32(28, buffer.sampleRate * 2, true);
  view.setUint16(32, 2, true); view.setUint16(34, 16, true);
  tag(36, "data"); view.setUint32(40, frames * 2, true);
  const samples = Array.from({length: channels}, (_, i) => buffer.getChannelData(i));
  for (let i = 0; i < frames; i++) {
    const mixed = samples.reduce((sum, channel) => sum + channel[i], 0) / channels;
    const s = Math.max(-1, Math.min(1, mixed));
    view.setInt16(44 + i*2, Math.round(s < 0 ? s*32768 : s*32767), true);
  }
  return bytes;
}

export async function generateWelcome(provider = "sarvam") {
  if (!import.meta.env.DEV) throw new Error("This tool is for local development only.");
  if (!['sarvam','auto'].includes(provider)) throw new Error("Unsupported provider selection.");
  if (running) throw new Error("Welcome generation is already running.");
  running = true;
  let context;
  try {
    const {data: {session}, error: sessionError} = await supabase.auth.getSession();
    if (sessionError || !session || session.user.is_anonymous) throw new Error("Sign in with Google on the local app first.");
    context = new AudioContext();
    const zip = new JSZip();
    for (let i = 0; i < lines.length; i++) {
      console.info(`Generating Sarvam welcome clip ${i+1}/3...`);
      const {data, error} = await supabase.functions.invoke("achara-tts", {
        body: {text: lines[i], language: "hinglish", gender: "male", speed: 1, provider},
      });
      if (error || !data?.audioContent) throw new Error(`Clip ${i+1}: ${data?.error || error?.message || 'No audio returned'}`);
      if (!/sarvam/i.test(String(data.provider ?? ''))) throw new Error(`Clip ${i+1}: backend did not confirm Sarvam (provider: ${data.provider || 'not reported'}). No archive saved.`);
      const decoded = Uint8Array.from(atob(data.audioContent), c => c.charCodeAt(0));
      const audio = await context.decodeAudioData(decoded.buffer);
      if (audio.duration < 0.25 || audio.duration > 60) throw new Error(`Clip ${i+1}: unexpected audio length.`);
      zip.file(`sarvam-${i}.wav`, wav(audio));
    }
    const blob = await zip.generateAsync({type:"blob", compression:"DEFLATE"});
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = "ACHARA_SARVAM_WELCOME_AUDIO.zip";
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
    console.info("Three confirmed Sarvam clips generated. Install the downloaded ZIP using the Python helper.");
  } finally {
    if (context) await context.close().catch(() => {});
    running = false;
  }
}
