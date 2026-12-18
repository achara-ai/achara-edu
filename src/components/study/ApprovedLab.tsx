import {useModelFullscreen} from './modelFullscreen';
import {AnatomyReference,PhysicsExperiment} from './NewLabResources';
import {useEffect,useRef,useState} from 'react';
import {findApproved,resourcesFor,type LabSubject,type ApprovedResource} from './approvedLabs';
export function ApprovedViewer({resource}:{resource:ApprovedResource}){
 if(resource.provider==='local-anatomy')return <AnatomyReference key={resource.id} resource={resource}/>;
 if(resource.provider==='native-physics')return <PhysicsExperiment key={resource.id} resource={resource}/>;
 return <ExternalViewer resource={resource}/>;
}
function ExternalViewer({resource}:{resource:ApprovedResource}){
 const host=useRef<HTMLDivElement>(null),[generation,G]=useState(0),[loaded,L]=useState(false),[slow,S]=useState(false);const screen=useModelFullscreen(host);
 useEffect(()=>{L(false);S(false);const t=setTimeout(()=>S(true),12000);return()=>clearTimeout(t)},[resource.id,generation]);
 return <div className="space-y-2"><div ref={host} style={screen.style} className="relative rounded-2xl overflow-hidden border bg-background"><iframe style={screen.full?{flex:1,height:"100%",maxHeight:"none",minHeight:0}:undefined} key={resource.id+generation} src={resource.embedUrl} title={resource.title+' interactive viewer'} className="block w-full h-[clamp(180px,40dvh,360px)]" sandbox="allow-scripts allow-same-origin allow-pointer-lock" allow="fullscreen" allowFullScreen referrerPolicy="strict-origin" onLoad={()=>L(true)}/><div className="flex flex-wrap gap-2 p-2"><button className="rounded-lg border px-3 py-2 text-sm" onClick={()=>void screen.toggle()}>{screen.full?"Minimize":"Fullscreen"}</button><button className="rounded-lg border px-3 py-2 text-sm" onClick={()=>G(n=>n+1)}>Reload viewer</button></div></div>{!loaded&&<p role="status" className="text-sm text-muted-foreground">{slow?'Viewer is taking longer than expected. Check your connection or retry.':'Loading interactive resource…'}</p>}<p className="text-xs text-muted-foreground">If the model is not visible, reload the viewer.</p><h3 className="text-lg font-semibold">{resource.title}</h3><p className="text-sm">{resource.description}</p><button className="rounded-lg border px-3 py-2 text-sm" onClick={()=>window.dispatchEvent(new CustomEvent('achara:copilot-command',{detail:{text:'Explain the school-level concepts in '+resource.title+'. Include key structures or variables and a revision question.'}}))}>Ask Copilot</button><details className="text-xs text-muted-foreground"><summary>Resource credits</summary><p>{resource.credit}</p></details></div>
}
export default function ApprovedLab({subject,requested}:{subject:LabSubject;requested:string}){
 const list=resourcesFor(subject),[id,I]=useState(()=>findApproved(subject,requested)?.id||list[0]?.id||'');
 useEffect(()=>{I(findApproved(subject,requested)?.id||resourcesFor(subject)[0]?.id||'')},[subject,requested]);
 const item=list.find(r=>r.id===id)||list[0];
 if(!item)return <p>No authorized interactive resources are installed.</p>;
 return <div className="space-y-3"><label className="flex flex-wrap items-center gap-2 text-sm">Choose resource<select className="rounded-xl border bg-background p-2 flex-1" value={item.id} onChange={e=>I(e.target.value)}>{list.map(r=><option key={r.id} value={r.id}>{r.title}</option>)}</select></label><ApprovedViewer key={item.id} resource={item}/></div>
}
