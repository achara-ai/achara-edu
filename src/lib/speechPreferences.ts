export type SpeechMode = 'auto'|'request'|'off';
export function speechMode(): SpeechMode { if(localStorage.getItem('achara-voice')==='false')return 'off'; const m=localStorage.getItem('achara-speech-mode');return m==='request'||m==='off'?m:'auto'; }
export function shouldSpeak(requested=false){const m=speechMode();return m==='auto'||(m==='request'&&requested);}
export async function functionError(error:unknown, fallback:string){const response=(error as {context?:unknown})?.context;if(response instanceof Response){try{const p=await response.clone().json();console.warn('Service request failed',response.status,p.error);}catch{console.warn('Service request failed',response.status)}}else console.warn('Service request failed',error);return fallback;}
