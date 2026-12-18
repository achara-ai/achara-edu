import {useEffect,useState,type RefObject} from 'react';
export function useModelFullscreen(host:RefObject<HTMLDivElement>){
 const [full,setFull]=useState(false);
 useEffect(()=>{const change=()=>setFull(document.fullscreenElement===host.current);document.addEventListener('fullscreenchange',change);change();return()=>document.removeEventListener('fullscreenchange',change)},[host]);
 const toggle=async()=>{const el=host.current;if(!el)return;try{if(document.fullscreenElement===el)await document.exitFullscreen();else if(full)setFull(false);else if(el.requestFullscreen)await el.requestFullscreen();else setFull(true)}catch{setFull(v=>!v)}};
 return {full,toggle,style:full?{position:'fixed' as const,inset:0,zIndex:9999,width:'100%',height:'100dvh',display:'flex',flexDirection:'column' as const,borderRadius:0}:undefined};
}
