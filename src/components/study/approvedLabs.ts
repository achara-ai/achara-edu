import config from './approvedLabResources.json';
import anatomyConfig from './downloadedAnatomy.json';
export type LabSubject='Biology'|'Physics';
export type ApprovedResource={id:string;subject:LabSubject;title:string;description:string;aliases:string[];provider:'biodigital'|'neetlab'|'local-anatomy'|'native-physics';embedUrl:string;credit:string;permissionReference:string};
const allowed:Record<ApprovedResource['provider'],string[]>={biodigital:['human.biodigital.com'],neetlab:['www.neetlab.co.in','simulations.neetlab.in','app.neetlab.in','neetlab.in'],'local-anatomy':[],'native-physics':[]};
export function validateResource(value:unknown):value is ApprovedResource {
 if(!value||typeof value!=='object')return false;
 const r=value as Partial<ApprovedResource>;
 if(!r.provider||!Object.prototype.hasOwnProperty.call(allowed,r.provider)||!r.subject||!['Biology','Physics'].includes(r.subject)||r.provider==='biodigital'&&r.subject!=='Biology')return false;
 if(!r.id||!/^[-a-z0-9]{1,80}$/.test(r.id)||!r.title?.trim()||!r.description?.trim()||!r.credit?.trim()||!r.permissionReference?.trim()||!Array.isArray(r.aliases)||r.aliases.some(a=>typeof a!=='string'||!a.trim()))return false;
 if(r.provider==='local-anatomy')return r.subject==='Biology'&&/^lab-assets\/reference-(heart|liver|kidney|brain|eye|lungs|stomach|skeleton)\.glb$/.test(r.embedUrl||'');
 if(r.provider==='native-physics')return r.subject==='Physics'&&['standing-wave','spring-motion','rc-charging','double-slit','boyle-law','buoyancy','snell-law'].includes(r.id)&&r.embedUrl==='native:'+r.id;
 try{const url=new URL(r.embedUrl||'');return url.protocol==='https:'&&!url.username&&!url.password&&!url.port&&allowed[r.provider].includes(url.hostname)&&url.pathname!=='/'&&(r.provider!=='biodigital'||url.pathname.startsWith('/viewer'));}catch{return false;}
}
const physicsResources:ApprovedResource[]=[
 {id:'standing-wave',title:'Standing waves on a string',description:'Explore harmonics, wavelength and frequency for a string fixed at both ends.',aliases:['standing wave','waves','harmonics'],subject:'Physics',provider:'native-physics',embedUrl:'native:standing-wave',credit:'Original ĀCHĀRA simulation; ideal string model.',permissionReference:'Original code'},
 {id:'spring-motion',title:'Mass and spring oscillation',description:'Change mass and spring constant to observe ideal simple harmonic motion.',aliases:['spring','oscillation','simple harmonic motion'],subject:'Physics',provider:'native-physics',embedUrl:'native:spring-motion',credit:'Original ĀCHĀRA simulation; ideal undamped oscillator.',permissionReference:'Original code'},
 {id:'rc-charging',title:'Capacitor charging and discharging',description:'Observe the exponential voltage response of an ideal RC circuit.',aliases:['capacitor','rc circuit','charging'],subject:'Physics',provider:'native-physics',embedUrl:'native:rc-charging',credit:'Original ĀCHĀRA simulation; ideal RC circuit.',permissionReference:'Original code'},
 {id:'double-slit',title:'Double-slit interference',description:'Explore how wavelength and slit separation affect the ideal interference pattern.',aliases:['interference','young double slit','light waves'],subject:'Physics',provider:'native-physics',embedUrl:'native:double-slit',credit:'Original ĀCHĀRA simulation; ideal narrow slits and small-angle approximation.',permissionReference:'Original code'}];
physicsResources.push({"id": "boyle-law", "title": "Boyle’s law — gas compression", "description": "Change volume and initial pressure at constant temperature; observe inverse pressure–volume behaviour.", "aliases": ["boyle", "ideal gas", "thermodynamics", "pressure volume"], "subject": "Physics", "provider": "native-physics", "embedUrl": "native:boyle-law", "credit": "Original ĀCHĀRA simulation; idealized school-level calculation.", "permissionReference": "Original code"});
physicsResources.push({"id": "buoyancy", "title": "Archimedes’ principle — buoyancy", "description": "Explore buoyant force as fluid density and displaced volume change.", "aliases": ["buoyancy", "archimedes", "floating", "displacement"], "subject": "Physics", "provider": "native-physics", "embedUrl": "native:buoyancy", "credit": "Original ĀCHĀRA simulation; idealized school-level calculation.", "permissionReference": "Original code"});
physicsResources.push({"id": "snell-law", "title": "Snell’s law — light refraction", "description": "Adjust incidence angle and refractive index to calculate refraction from air.", "aliases": ["refraction", "snell", "optics", "refractive index"], "subject": "Physics", "provider": "native-physics", "embedUrl": "native:snell-law", "credit": "Original ĀCHĀRA simulation; idealized school-level calculation.", "permissionReference": "Original code"});
const custom:ApprovedResource[]=(Array.isArray(config.resources)?config.resources as unknown[]:[]).filter(validateResource);
const useCustom=(subject:LabSubject)=>(subject==='Biology'?config.replaceBiology:config.replacePhysics)===true&&custom.some(r=>r.subject===subject);
const candidates:unknown[]=[...custom.filter(r=>useCustom(r.subject)),...(useCustom('Biology')?[]:anatomyConfig.resources),...(useCustom('Physics')?[]:physicsResources)];
export const approvedResources:ApprovedResource[]=candidates.filter(validateResource).filter((r,i,a)=>a.findIndex(v=>v.id===r.id)===i);
export const resourcesFor=(subject:LabSubject)=>approvedResources.filter(r=>r.subject===subject);
export const replacementEnabled=(subject:LabSubject)=>resourcesFor(subject).length>0;
const normalize=(s:string)=>s.toLowerCase().replace(/[^a-z0-9 ]/g,' ').replace(/\s+/g,' ').trim();
export function findApproved(subject:LabSubject,query:string){const q=normalize(query);if(!q)return undefined;return resourcesFor(subject).find(r=>[r.id,r.title,...r.aliases].some(a=>normalize(a)===q))||resourcesFor(subject).find(r=>[r.title,...r.aliases].some(a=>q.includes(normalize(a))));}
export function legacyBiologyVisual(name:string){return ['Human lungs','Flower anatomy'].includes(name);}
