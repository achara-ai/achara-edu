export type SpeechMode = 'auto'|'request'|'off';
export function speechMode(): SpeechMode { if(localStorage.getItem('achara-voice')==='false')return 'off'; const m=localStorage.getItem('achara-speech-mode');return m==='auto'||m==='off'?m:'request'; }
export function shouldSpeak(requested=false){const m=speechMode();return m==='auto'||(m==='request'&&requested);}
export async function functionError(error:unknown, fallback:string){const response=(error as {context?:unknown})?.context;if(response instanceof Response){try{const p=await response.clone().json();return String(p.error||fallback);}catch{/* not JSON */}}return (error as {message?:string})?.message||fallback;}
