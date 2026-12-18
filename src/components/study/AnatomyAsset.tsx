import {useModelFullscreen} from './modelFullscreen';
import {createElement,useEffect,useRef,useState} from 'react';
import WebGLViewer from './WebGLViewer';
import type {Scene} from './labModels';
const root=import.meta.env.BASE_URL+'lab-assets/';
const names:Record<string,string>={'Human heart':'heart','Human heart — exterior':'heart','Human eye':'eye','Human eye — exterior':'eye','Human brain':'brain'};
let loading:Promise<unknown>|undefined;
// Public assets must be loaded by a browser module script, not Vite imports.
function register(): Promise<unknown> {
  if (customElements.get('model-viewer')) return Promise.resolve();
  if (!loading) {
    loading = new Promise<void>((resolve, reject) => {
      const script = document.createElement('script');
      script.type = 'module';
      script.src = root + 'model-viewer.min.js';
      let settled = false;
      const finish = (error?: Error) => {
        if (settled) return;
        settled = true;
        window.clearTimeout(timer);
        script.onerror = null;
        script.onload = null;
        if (error) { script.remove(); reject(error); }
        else resolve();
      };
      const timer = window.setTimeout(() => {
        finish(new Error('Anatomy viewer registration timed out'));
      }, 25000);
      script.onerror = () => finish(new Error('Anatomy viewer script failed to load'));
      script.onload = () => {
        if (customElements.get('model-viewer')) finish();
      };
      void customElements.whenDefined('model-viewer').then(() => finish(), e => finish(new Error(String(e))));
      document.head.appendChild(script);
    }).catch(error => {
      loading = undefined;
      throw error;
    });
  }
  return loading;
}
type ModelElement=HTMLElement&{getCameraOrbit?:()=>{theta:number;phi:number;radius:number};cameraOrbit?:string;getFieldOfView?:()=>number;fieldOfView?:string;jumpCameraToGoal?:()=>void;model?:{materials?:{name:string}[]}};
export default function AnatomyAsset({scene}:{scene:Scene}){
 const id=names[scene.title],host=useRef<HTMLDivElement>(null),model=useRef<ModelElement|null>(null);
 const screen=useModelFullscreen(host);
 const [status,setStatus]=useState<'checking'|'ready'|'unavailable'>('checking'),[detailed,setDetailed]=useState(true),[loaded,L]=useState(false),[spin,S]=useState(false);
 useEffect(()=>{let active=true;const a=new AbortController();setStatus('checking');setDetailed(true);L(false);if(!id){setStatus('unavailable');return;}
  (async()=>{try{const r=await fetch(root+'installed.json',{signal:a.signal,cache:'no-cache'});if(!r.ok)throw Error('Not installed');const j=await r.json();if(!Array.isArray(j.models)||!j.models.includes(id))throw Error('Not installed');await register();if(active)setStatus('ready');}catch{if(active)setStatus('unavailable')}})();return()=>{active=false;a.abort()};},[id]);
 const useAsset=status==='ready'&&detailed;
 useEffect(()=>{if(!useAsset)return;const el=model.current;if(!el)return;const onLoad=()=>L(true),onError=()=>{L(false);setStatus('unavailable')};if((el as ModelElement & {loaded?:boolean}).loaded)onLoad();el.addEventListener('load',onLoad);el.addEventListener('error',onError);const timer=window.setTimeout(()=>{if(!(el as ModelElement & {loaded?:boolean}).loaded)onError()},25000);return()=>{clearTimeout(timer);el.removeEventListener('load',onLoad);el.removeEventListener('error',onError)};},[useAsset,id]);
 useEffect(()=>{if(!useAsset)return;function act(e:Event){const el=model.current;if(!el)return;const c=(e as CustomEvent).detail,orb=el.getCameraOrbit?.();if(c==='reset'){el.cameraOrbit='auto auto auto';el.fieldOfView='auto';el.jumpCameraToGoal?.();}else if(c==='rotate'&&orb){el.cameraOrbit=`${orb.theta+Math.PI/4}rad ${orb.phi}rad ${orb.radius}m`;}else if((c==='in'||c==='out')&&orb){el.cameraOrbit=`${orb.theta}rad ${orb.phi}rad ${orb.radius*(c==='in'?.85:1.18)}m`;}}window.addEventListener('achara:lab-camera',act);return()=>window.removeEventListener('achara:lab-camera',act);},[useAsset]);
 if(!id)return <WebGLViewer scene={scene}/>;
 return <div className="space-y-2">{status==='ready'&&<div className="flex flex-wrap gap-2 text-xs" role="group" aria-label="Anatomy view"><button className={'border rounded-lg px-3 py-2 '+(detailed?'ring-2 ring-primary':'')} onClick={()=>{if(!detailed)L(false);setDetailed(true)}}>Detailed anatomy</button><button className={'border rounded-lg px-3 py-2 '+(!detailed?'ring-2 ring-primary':'')} onClick={()=>setDetailed(false)}>Interactive lesson</button></div>}{useAsset?<><div ref={host} style={screen.style} className="relative rounded-2xl overflow-hidden border border-violet-500/30 bg-[#111522] ">{createElement('model-viewer',{key:id,ref:(e:ModelElement|null)=>{model.current=e},src:root+id+'.glb',alt:scene.title+' detailed reference anatomy',style:{width:'100%',height:screen.full?'100%':'clamp(220px,34svh,340px)',maxHeight:screen.full?'none':undefined,flex:screen.full?1:undefined,minHeight:0,display:'block',background:'radial-gradient(ellipse at 50% 42%, #303c50 0%, #111522 70%)'},'camera-controls':true,'touch-action':'none','shadow-intensity':'0.65','shadow-softness':'0.85',exposure:'1.1','interaction-prompt':'none','auto-rotate':spin?'':undefined})}{!loaded&&<span className="absolute bottom-3 left-3 text-xs text-white">Loading detailed anatomy…</span>}<button className="absolute top-2 right-2 rounded-lg bg-black/60 px-2 py-1 text-xs text-white" onClick={()=>void screen.toggle()}>{screen.full?"Minimize":"Fullscreen"}</button></div><div className="flex flex-wrap gap-2 text-xs"><button className="border rounded-lg px-3 py-2" onClick={()=>S(v=>!v)}>{spin?'Stop rotation':'Auto rotate'}</button><button className="border rounded-lg px-3 py-2" onClick={()=>window.dispatchEvent(new CustomEvent('achara:lab-camera',{detail:'reset'}))}>Reset view</button><span className="self-center text-muted-foreground">Reference anatomy · switch to Interactive lesson for labels and animations.</span></div></>:<><WebGLViewer scene={scene}/>{status==='unavailable'&&<p className="text-xs text-muted-foreground">Interactive teaching view · detailed anatomy asset not installed or unavailable.</p>}</>}</div>;
}
