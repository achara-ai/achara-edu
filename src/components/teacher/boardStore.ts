import {opticsNames,opticsKey} from '@/components/study/OpticsLab';
import {curriculumResources,curriculumByValue} from '@/components/study/curriculumCatalog';
import {approvedResources,replacementEnabled,legacyBiologyVisual} from '@/components/study/approvedLabs';
import {biologyNames,physicsNames} from '@/components/study/labModels';
import {computerNames} from '@/components/study/labComputer';
import {extraNames,geographyNames,extraMathNames} from '@/components/visuals/extraScenes';
import {molecules} from '@/components/study/labChemistry';
export type Point = {x:number;y:number};
export type Stroke = {points:Point[];color:string;width:number;erase:boolean;opacity?:number;penType?:string;area?:boolean};
export type Kind = 'graph'|'circuit'|'biology'|'physics'|'chemistry'|'file'|'text'|'visual'|'computer';
export type BoardObject = {id:string;kind:Kind;title:string;value:string;x:number;y:number;w:number;h:number;a?:number;b?:number;stage?:number;credit?:string};
export type Board = {version:1;title:string;topic:string;background:'black'|'white'|'green';strokes:Stroke[];objects:BoardObject[];pages?:{strokes:Stroke[];objects:BoardObject[]}[];pageIndex?:number;documentId?:string;saveAnnotations?:boolean};
export type SavedBoard = {id:string;owner:string;updated:number;board:Board};
export type LocalFile = {id:string;owner:string;name:string;type:string;size:number;blob:Blob;credit?:string};
export const newId=()=>crypto.randomUUID?.()??`${Date.now()}-${Math.random().toString(36).slice(2)}`;
export const blankBoard=():Board=>({version:1,title:'Untitled board',topic:'',background:'black',strokes:[],objects:[]});
export const clamp=(n:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,n));
let dbPromise:Promise<IDBDatabase>|undefined;
function db(){if(!dbPromise)dbPromise=new Promise<IDBDatabase>((resolve,reject)=>{const r=indexedDB.open('achara-teacher-2.1.0',1);r.onupgradeneeded=()=>{for(const name of ['boards','files'])if(!r.result.objectStoreNames.contains(name))r.result.createObjectStore(name,{keyPath:'id'}).createIndex('owner','owner');};r.onsuccess=()=>{r.result.onversionchange=()=>{r.result.close();dbPromise=undefined;};resolve(r.result)};r.onerror=()=>reject(r.error);r.onblocked=()=>reject(new Error('Close other board tabs and try again.'));}).catch(e=>{dbPromise=undefined;throw e});return dbPromise;}
async function read<T>(store:string,key:string):Promise<T|undefined>{const d=await db();return new Promise((resolve,reject)=>{const tx=d.transaction(store,'readonly'),r=tx.objectStore(store).get(key);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});}
async function write(store:string,value:SavedBoard|LocalFile){const d=await db();return new Promise<void>((resolve,reject)=>{const tx=d.transaction(store,'readwrite');tx.objectStore(store).put(value);tx.oncomplete=()=>resolve();tx.onabort=tx.onerror=()=>reject(tx.error??new Error('Local write failed'));});}
async function list<T>(store:string,owner:string):Promise<T[]>{const d=await db();return new Promise((resolve,reject)=>{const r=d.transaction(store,'readonly').objectStore(store).index('owner').getAll(owner);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});}
async function remove(store:string,id:string,owner:string){const value=await read<SavedBoard|LocalFile>(store,id);if(value?.owner!==owner)return;const d=await db();return new Promise<void>((resolve,reject)=>{const tx=d.transaction(store,'readwrite');tx.objectStore(store).delete(id);tx.oncomplete=()=>resolve();tx.onabort=tx.onerror=()=>reject(tx.error);});}
export const draftId=(owner:string)=>owner+':draft';
export async function loadDraft(owner:string){const r=await read<SavedBoard>('boards',draftId(owner));return r?.owner===owner?r.board:undefined;}
export function saveBoard(owner:string,board:Board,id=draftId(owner)){return write('boards',{id,owner,board,updated:Date.now()});}
export const listBoards=(owner:string)=>list<SavedBoard>('boards',owner).then(a=>a.filter(b=>b.id!==draftId(owner)).sort((a,b)=>b.updated-a.updated));
export const deleteBoard=(owner:string,id:string)=>remove('boards',id,owner);
export const listFiles=(owner:string)=>list<LocalFile>('files',owner);
export async function loadFile(owner:string,id:string){const r=await read<LocalFile>('files',id);return r?.owner===owner?r:undefined;}
export const deleteFile=(owner:string,id:string)=>remove('files',id,owner);
export async function importFile(owner:string,file:File,credit?:string){if(file.size>30*1024*1024)throw new Error('Use files smaller than 30 MB.');if(!['image/png','image/jpeg','image/webp','image/gif','application/pdf','text/plain'].includes(file.type))throw new Error('Choose a PNG, JPEG, WebP, GIF, PDF or plain-text file.');const entry={id:newId(),owner,name:file.name.slice(0,180),type:file.type,size:file.size,blob:file,credit};await write('files',entry);return entry;}
export function download(blob:Blob,name:string){const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),15000);}
export type Resource={kind:Kind;title:string;value:string;description:string;tags:string[];credit?:string};
export const resources:Resource[]=[
 {kind:'biology',title:'Human heart · interior',value:'Human heart',description:'Rotate and inspect chambers, vessels and labels.',tags:['heart','circulatory','blood','cardiac']},
 {kind:'biology',title:'Human heart · exterior',value:'Human heart — exterior',description:'Explore the exterior anatomy.',tags:['heart','circulatory','blood']},
 {kind:'biology',title:'Human eye',value:'Human eye',description:'Explore eye anatomy and sections.',tags:['eye','vision','retina']},
 {kind:'biology',title:'Human brain',value:'Human brain',description:'Explore regions of the brain.',tags:['brain','nervous']},
 {kind:'biology',title:'Animal cell',value:'Animal cell',description:'Inspect cellular structures.',tags:['cell','tissue','organelle']},
 {kind:'biology',title:'Plant cell',value:'Plant cell',description:'Inspect cell wall and organelles.',tags:['plant','cell','photosynthesis']},
 {kind:'biology',title:'DNA double helix',value:'DNA double helix',description:'Explore the molecular model.',tags:['dna','gene','genetics']},
 {kind:'biology',title:'Neuron',value:'Neuron',description:'Explore nerve cell structures.',tags:['neuron','nerve','brain']},
 {kind:'biology',title:'Nephron',value:'Nephron',description:'Explore the functional unit of the kidney.',tags:['kidney','nephron']},
 {kind:'biology',title:'Mitosis',value:'Mitosis',description:'Explore cell division.',tags:['cell','mitosis','division']},
 {kind:'chemistry',title:'Water · H₂O',value:'water',description:'Interactive molecular geometry.',tags:['water','h2o','bond','molecule','chemistry']},
 {kind:'chemistry',title:'Methane · CH₄',value:'methane',description:'Tetrahedral geometry.',tags:['methane','ch4','bond','molecule','chemistry']},
 {kind:'chemistry',title:'Carbon dioxide · CO₂',value:'carbon dioxide',description:'Linear molecular geometry.',tags:['carbon dioxide','co2','bond','molecule','chemistry']},
 {kind:'chemistry',title:'Ammonia · NH₃',value:'ammonia',description:'Trigonal pyramidal geometry.',tags:['ammonia','nh3','bond','molecule','chemistry']},
 {kind:'graph',title:'Sine graph',value:'sin',description:'Change amplitude and frequency.',tags:['sin','sine','trigonometry','wave','oscillation']},
 {kind:'graph',title:'Cosine graph',value:'cos',description:'Change amplitude and frequency.',tags:['cos','cosine','trigonometry','wave']},
 {kind:'graph',title:'Quadratic graph',value:'quadratic',description:'Change curvature and vertical offset.',tags:['quadratic','parabola','polynomial','x²','x^2']},
 {kind:'graph',title:'Linear graph',value:'linear',description:'Change slope and intercept.',tags:['linear','slope','straight line','equation']},
 {kind:'circuit',title:'Ohm’s law',value:'ohm',description:'Change voltage and resistance in a virtual circuit.',tags:['ohm','circuit','voltage','current','resistance','electricity']},
 {kind:'physics',title:'Convex lens',value:'Convex lens',description:'Explore a ray model.',tags:['optics','lens','refraction']},
 {kind:'physics',title:'Simple pendulum',value:'Simple pendulum',description:'Explore periodic motion.',tags:['pendulum','oscillation','motion']},
 {kind:'physics',title:'Planetary orbit',value:'Planetary orbit',description:'Explore a conceptual orbit.',tags:['planet','orbit','astronomy']},
 {kind:'physics',title:'Electric dipole',value:'Electric dipole',description:'Explore the electric field model.',tags:['dipole','electric','charge']},
];
const modelTags:Record<string,string[]>={'Volcano cross-section':['volcano','magma','lava'],'Glacier valley':['glacier','glacial','erosion'],'Cube cross-sections':['cube','cross section','cross-section','solid geometry'],'Solar system':['planet','solar system','astronomy','space'],'Earth seasons':['season','solstice','equinox','earth tilt'],'Solar and lunar eclipses':['eclipse','moon','sun','astronomy'],'River basin':['river','watershed','drainage','tributary'],'Unit circle':['trigonometry','unit circle','sine','cosine'],'Vector addition':['vector','resultant'],'Parabola and tangent':['parabola','tangent','derivative','calculus'],'3D coordinates':['coordinate','cartesian','vector'],'Earth layers':['earth layers','geology','mantle','core'],'Water cycle':['water cycle','evaporation','condensation','rain','precipitation'],'Plate boundaries':['tectonic','earthquake','divergent','plate boundary'],'Latitude and longitude':['latitude','longitude','equator','meridian'],'Moon phases':['moon','lunar','astronomy'],'Human lungs':['lung','respiration','breathing','alveoli'],'Flower anatomy':['flower','pollination','stamen','anther'],'Geometric solids':['geometry','sphere','cube','cylinder','volume'],'Electromagnetic induction':['induction','faraday','magnetic flux'],'AC generator':['generator','alternating current'],'Projectile motion':['projectile','motion'],'Parallel plate capacitor':['capacitor','capacitance'],'Magnetic field around wire':['magnetic field','wire','current'],'PN junction':['diode','semiconductor','pn junction']};
for(const [kind,names] of [['biology',biologyNames],['physics',physicsNames],['visual',extraNames],['computer',computerNames]] as const){for(const name of names){if(resources.some(r=>r.kind===kind&&r.value===name))continue;resources.push({kind,title:name,value:name,description:kind==='computer'?'Interactive computer science demonstration.':'Interactive labelled teaching model.',tags:[name.toLowerCase(),...(modelTags[name]||[])]});}}
// Replace only the two selected catalogues once approved content is installed. Saved boards are not deleted.
for(let i=resources.length-1;i>=0;i--){const r=resources[i];if(replacementEnabled('Biology')&&(r.kind==='biology'||r.kind==='visual'&&legacyBiologyVisual(r.value))||replacementEnabled('Physics')&&r.kind==='physics'&&r.value!=='Planetary orbit')resources.splice(i,1);}
// The old orbit kind remains renderable for saved boards; new insertions use the Earth & space catalogue.
for(let i=resources.length-1;i>=0;i--)if(resources[i].kind==='physics'&&resources[i].value==='Planetary orbit')resources.splice(i,1);
for(const [key,m] of Object.entries(molecules)){if(resources.some(r=>r.kind==='chemistry'&&r.value===key))continue;resources.push({kind:'chemistry',title:m.title,value:key,description:m.description,tags:[key.toLowerCase(),'chemistry','compound','molecule']});}
for(const r of approvedResources){if(!replacementEnabled(r.subject))continue;resources.push({kind:r.subject==='Biology'?'biology':'physics',title:r.title,value:r.id,description:r.description,tags:[r.title.toLowerCase(),...r.aliases.map(a=>a.toLowerCase())],credit:r.credit});}
for(const r of curriculumResources) resources.push({kind:'visual',title:r.title,value:'curriculum:'+r.id,description:r.description,tags:r.tags});
for(const name of opticsNames){resources.push({kind:'visual',title:name,value:'optics:'+name,description:'Adjust experimental parameters and observe image formation or refraction.',tags:[name.toLowerCase(),'optics',...((name.includes('Lens'))?['lens',name.startsWith('Converging')?'convex lens':'concave lens']:[])]});}
export function suggestions(topic:string){
 const q=' '+topic.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ')+' ';
 const exact=computerNames.filter(n=>q.includes(' '+n.toLowerCase()+' ')).sort((a,b)=>b.length-a.length)[0];
 if(exact)return resources.filter(r=>r.kind==='computer'&&r.value===exact);
 return resources.map(r=>({r,score:r.tags.reduce((sum,t)=>{const tag=t.toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();return sum+(tag&&(q.includes(' '+tag+' ')||q.includes(' '+tag+'s '))?tag.length*tag.length:0)},0)})).filter(x=>x.score>0).sort((a,b)=>b.score-a.score).map(x=>x.r);
}

export const resourceSubjects=['All','Biology','Physics','Chemistry','Mathematics','Astrology','Computer Science','Circuits'] as const;
export type ResourceSubject=typeof resourceSubjects[number];
export function resourceSubject(r:Resource):ResourceSubject{
 if(r.value.startsWith('optics:'))return 'Physics';const school=curriculumByValue(r.value);if(school)return school.subject;
 if(r.kind==='biology'||r.kind==='visual'&&legacyBiologyVisual(r.value))return 'Biology';
 if(r.kind==='physics')return r.value==='Planetary orbit'?'Astrology':'Physics';
 if(r.kind==='chemistry')return 'Chemistry';
 if(r.kind==='graph'||r.kind==='visual'&&extraMathNames.some(n=>n===r.value))return 'Mathematics';
 if(r.kind==='visual'&&geographyNames.some(n=>n===r.value))return 'Astrology';
 if(r.kind==='computer')return 'Computer Science';if(r.kind==='circuit')return 'Circuits';return 'All';
}
