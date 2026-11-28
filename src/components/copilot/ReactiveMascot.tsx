import { useEffect,useState } from 'react';
import { getSpeechPlaybackState } from '@/components/voice/VoiceButton';
export default function ReactiveMascot({busy,listening,feedback,teaching}:{busy:boolean;listening:boolean;feedback:string;teaching:boolean}){
 const [mic,setMic]=useState('idle'),[speech,setSpeech]=useState(getSpeechPlaybackState),[rest,setRest]=useState(false);
 useEffect(()=>{const m=(e:Event)=>setMic((e as CustomEvent).detail),s=()=>setSpeech(getSpeechPlaybackState());window.addEventListener('achara:mic-state',m);window.addEventListener('achara:speech-state',s);return()=>{window.removeEventListener('achara:mic-state',m);window.removeEventListener('achara:speech-state',s);};},[]);
 const state=mic==='listening'||listening?'listening':speech==='playing'?(teaching?'teaching':'speaking'):busy||mic==='thinking'||speech==='preparing'?'thinking':feedback==='error'?'error':feedback==='success'?'success':rest?'sleep':'idle';
 useEffect(()=>{setRest(false);const t=setTimeout(()=>setRest(true),60000);return()=>clearTimeout(t);},[busy,listening,speech,mic,feedback]);
 return <span className={'copilot-reactive '+state} title={state}><img src={'/copilot/'+state+'.webp'} alt={'Copilot '+state} draggable={false}/>{(state==='speaking'||state==='teaching'||state==='listening')&&<span className="copilot-wave" aria-hidden="true"><i/><i/><i/></span>}</span>;
}