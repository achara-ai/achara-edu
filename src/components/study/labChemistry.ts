import {offlineConformers} from "./offlineConformers";
type Point={x:number;y:number;z:number;r?:number;color?:string;label?:string};
type Edge={a:number;b:number;order?:number;color?:string};
export type Model={title:string;description:string;points:Point[];edges:Edge[];source?:string;bondLesson?:string;ionic?:boolean};
const pt=(x:number,y:number,z:number,label='',color='#a78bfa',r=.16):Point=>({x,y,z,label,color,r});
const edge=(a:number,b:number,order=1):Edge=>({a,b,order});
const colors:Record<string,string>={H:'#f1f5f9',C:'#555c68',O:'#e04444',N:'#4169e1',Na:'#a67de4',Cl:'#36c85c',S:'#f5ce32',P:'#ff9840',He:'#67e8f9',F:'#78da78',Br:'#a54632',I:'#8c55b2',B:'#e7b39a',Si:'#d3a87d'};
const atom=(symbol:string,x=0,y=0,z=0)=>pt(x,y,z,symbol,colors[symbol]||'#94a3b8',({H:.13,C:.24,N:.235,O:.225,F:.215,Cl:.29,Na:.31,S:.30,P:.29,Br:.32,I:.36,B:.25,Si:.29} as Record<string,number>)[symbol]||.24);
function molecule(title:string,description:string,points:Point[],edges:Edge[],bondLesson:string,ionic=false):Model{return {title,description,points,edges,bondLesson,ionic,source:'Built-in school conformer; coordinates are approximate. Use PubChem for a database conformer when available.'};}
const tet=[[1,1,1],[-1,-1,1],[-1,1,-1],[1,-1,-1]];
export const molecules:Record<string,Model>={
 water:molecule('Water · H₂O','Bent, about 104.5°. Two O–H polar covalent bonds.',[atom('O'),atom('H',.758,.587,0),atom('H',-.758,.587,0)],[edge(0,1),edge(0,2)],'Oxygen shares one electron pair with each hydrogen. Two lone pairs remain on oxygen; the arrangement is bent.'),
 methane:molecule('Methane · CH₄','Tetrahedral, about 109.5°.',[atom('C'),...tet.map(([x,y,z])=>atom('H',x*.65,y*.65,z*.65))],tet.map((_,i)=>edge(0,i+1)),'Carbon shares one electron pair with each of four hydrogen atoms.'),
 ammonia:molecule('Ammonia · NH₃','Trigonal pyramidal, approximately 107°.',[atom('N',0,0,0),...Array.from({length:3},(_,i)=>atom('H',Math.cos(i*2*Math.PI/3)*.94,-.37,Math.sin(i*2*Math.PI/3)*.94))],[edge(0,1),edge(0,2),edge(0,3)],'Nitrogen shares three pairs with hydrogen and retains one lone pair.'),
 'carbon dioxide':molecule('Carbon dioxide · CO₂','Linear, 180°; two C=O double bonds.',[atom('C'),atom('O',-1.16,0,0),atom('O',1.16,0,0)],[edge(0,1,2),edge(0,2,2)],'Each C=O double bond represents two shared electron pairs.'),
 hydrogen:molecule('Hydrogen molecule · H₂','A single covalent bond.',[atom('H',-.371,0,0),atom('H',.371,0,0)],[edge(0,1)],'Each hydrogen contributes one electron to a shared pair.'),
 oxygen:molecule('Oxygen molecule · O₂','School-level Lewis model with a double bond.',[atom('O',-.6,0,0),atom('O',.6,0,0)],[edge(0,1,2)],'The Lewis model represents two shared electron pairs; molecular orbital theory is needed to explain its magnetism.'),
 nitrogen:molecule('Nitrogen molecule · N₂','A triple bond in the Lewis model.',[atom('N',-.55,0,0),atom('N',.55,0,0)],[edge(0,1,3)],'The atoms share three electron pairs in the Lewis representation.'),
 'sodium chloride':molecule('Sodium chloride · NaCl','Ionic attraction; a pair is shown, not the full crystal lattice.',[atom('Na',-.7,0,0),atom('Cl',.7,0,0)],[edge(0,1)],'The school-level ionic model shows a valence electron transferred from sodium to chlorine, leaving Na⁺ and Cl⁻. The solid forms an extended ionic lattice.',true),
};
const aliases:Record<string,string>={h2o:'water',ch4:'methane',nh3:'ammonia',co2:'carbon dioxide',h2:'hydrogen',o2:'oxygen',n2:'nitrogen',nacl:'sodium chloride',salt:'sodium chloride',paani:'water','पानी':'water'};
const elements='H He Li Be B C N O F Ne Na Mg Al Si P S Cl Ar K Ca Sc Ti V Cr Mn Fe Co Ni Cu Zn Ga Ge As Se Br Kr Rb Sr Y Zr Nb Mo Tc Ru Rh Pd Ag Cd In Sn Sb Te I Xe Cs Ba La Ce Pr Nd Pm Sm Eu Gd Tb Dy Ho Er Tm Yb Lu Hf Ta W Re Os Ir Pt Au Hg Tl Pb Bi Po At Rn Fr Ra Ac Th Pa U Np Pu Am Cm Bk Cf Es Fm Md No Lr Rf Db Sg Bh Hs Mt Ds Rg Cn Nh Fl Mc Lv Ts Og'.split(' ');
const names='hydrogen helium lithium beryllium boron carbon nitrogen oxygen fluorine neon sodium magnesium aluminium silicon phosphorus sulfur chlorine argon potassium calcium'.split(' ');
function keyOf(q:string){return q.normalize('NFKC').trim().toLowerCase().replace(/[.!?।]+$/,'').trim().replace(/\s+/g,' ');}
function findLocal(q:string):Model|undefined{
 const k=keyOf(q), key=Object.prototype.hasOwnProperty.call(aliases,k)?aliases[k]:k;
 if(Object.prototype.hasOwnProperty.call(molecules,key))return molecules[key];
 const term=k.replace(/\s+atom$/,'');
 const n=elements.findIndex((e,i)=>e.toLowerCase()===term||names[i]===term);
 if(n>=0)return {title:elements[n]+' atom',description:`Atomic number ${n+1}. An isolated atom has no bonds; its electron distribution depends on its electronic state.`,points:[atom(elements[n])],edges:[],source:'Symbolic atom model; Bohr-style shells for elements 1–20, not literal electron orbits.'};
}
const extra:Record<string,string>={glucose:'5793',sucrose:'5988',glycine:'750',alanine:'5950',caffeine:'2519',citricacid:'311',fructose:'5984',lacticacid:'612',urea:'1176'};
const conformerCache=new Map<string,Model>();
export async function loadModel(q:string,signal:AbortSignal,preferConformer=false):Promise<Model>{
 const local=findLocal(q);if(local&&!preferConformer)return local;
 if(local&&preferConformer){if(local.ionic||local.title.endsWith(' atom'))throw new Error('A discrete 3D conformer is not suitable for this ionic lattice or isolated atom.');q=local.title.split(' · ')[0].replace(/ molecule$/i,'');}
 const extraKey=keyOf(q).replace(/ /g,'');const cached=conformerCache.get(extraKey);if(cached)return cached;
 let cid=Object.prototype.hasOwnProperty.call(extra,extraKey)?extra[extraKey]:undefined;
 if(!cid){
  const res=await fetch(`https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/name/${encodeURIComponent(q)}/cids/JSON`,{signal});
  if(!res.ok)throw new Error('No exact PubChem name match. Try a full compound name or a built-in formula.');
  const json=await res.json();const ids=json?.IdentifierList?.CID;
  if(!Array.isArray(ids)||ids.length!==1||!Number.isInteger(ids[0]))throw new Error('Ambiguous compound name. Specify an exact name or stereoisomer.');
  cid=String(ids[0]);
 }
 const res=await fetch(`https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/cid/${cid}/record/SDF?record_type=3d`,{signal});
 if(!res.ok)throw new Error('PubChem 3D record unavailable. Try a built-in model.');
 const lines=(await res.text()).replace(/\r/g,'').split('\n');
 if(!lines[3]?.includes('V2000'))throw new Error('Unsupported structure record.');
 const n=Number(lines[3].slice(0,3)),m=Number(lines[3].slice(3,6));
 if(!Number.isInteger(n)||n<1||n>250||!Number.isInteger(m)||m<0||m>750||lines.length<4+n+m)throw new Error('Invalid structure record.');
 const points=lines.slice(4,4+n).map(line=>{const [x,y,z,s]=line.trim().split(/\s+/);if(![x,y,z].every(v=>Number.isFinite(+v))||!elements.includes(s))throw new Error('Invalid atom record.');return atom(s,+x,+y,+z);});
 const edges=lines.slice(4+n,4+n+m).map(l=>{const a=Number(l.slice(0,3))-1,b=Number(l.slice(3,6))-1,o=Number(l.slice(6,9));if(![a,b].every(v=>Number.isInteger(v)&&v>=0&&v<n))throw new Error('Invalid bond record.');return edge(a,b,o>=1&&o<=3?o:1);});
 const result:Model={title:local?.title||q,points,edges,description:(local?local.description+' ':'')+'Computed 3D conformer; bonding lines represent stored connectivity, not a reaction pathway.',source:`PubChem CID ${cid} · computed conformer`,bondLesson:local?.bondLesson};if(conformerCache.size>=30)conformerCache.delete(conformerCache.keys().next().value!);conformerCache.set(extraKey,result);return result;
}
import {sphere,tube,path,ring,type Vec,type Body,type Scene} from './labModels';
const extraModels:Record<string,Model>={
 'hydrogen chloride':molecule('Hydrogen chloride · HCl','Linear polar covalent molecule.',[atom('H',-.64,0,0),atom('Cl',.64,0,0)],[edge(0,1)],'Chlorine attracts the shared electron pair more strongly.'),
 ethene:molecule('Ethene · C₂H₄','Planar sp² carbon; approximate bond angles 120°.',[atom('C',-.65,0,0),atom('C',.65,0,0),atom('H',-1.2,.95,0),atom('H',-1.2,-.95,0),atom('H',1.2,.95,0),atom('H',1.2,-.95,0)],[edge(0,1,2),edge(0,2),edge(0,3),edge(1,4),edge(1,5)],'One sigma and one pi bond between carbons; rotation is restricted.'),
 ethyne:molecule('Ethyne · C₂H₂','Linear sp carbon, 180°.',[atom('C',-.6,0,0),atom('C',.6,0,0),atom('H',-1.65,0,0),atom('H',1.65,0,0)],[edge(0,1,3),edge(0,2),edge(1,3)],'One sigma bond and two pi bonds between the carbons.'),
 benzene:molecule('Benzene · C₆H₆','Planar aromatic ring; alternating lines are a Kekulé representation.',[...Array.from({length:6},(_,i)=>atom('C',1.4*Math.cos(i*Math.PI/3),1.4*Math.sin(i*Math.PI/3),0)),...Array.from({length:6},(_,i)=>atom('H',2.48*Math.cos(i*Math.PI/3),2.48*Math.sin(i*Math.PI/3),0))],[...Array.from({length:6},(_,i)=>edge(i,(i+1)%6,i%2?1:2)),...Array.from({length:6},(_,i)=>edge(i,i+6))],'Six pi electrons are delocalized; the ring bonds are equivalent.'),
 'boron trifluoride':molecule('Boron trifluoride · BF₃','Trigonal planar, 120°, sp² (school model). Nonpolar overall.',[atom('B'),...Array.from({length:3},(_,i)=>atom('F',1.25*Math.cos(i*2*Math.PI/3),1.25*Math.sin(i*2*Math.PI/3),0))],[edge(0,1),edge(0,2),edge(0,3)],'Boron shares three pairs with fluorine; the simple Lewis structure has six electrons around boron.'),
 'ammonium ion':molecule('Ammonium ion · NH₄⁺','Tetrahedral, 109.5°, sp³. Charged ion.',[atom('N'),...tet.map(([x,y,z])=>atom('H',x*.65,y*.65,z*.65))],tet.map((_,i)=>edge(0,i+1)),'NH₃ donates a lone pair to H⁺ in a coordinate-bond representation. In NH₄⁺ the four bonds are equivalent.'),
 'sulfur dioxide':molecule('Sulfur dioxide · SO₂','Bent, ≈119°. Polar; resonance is required to describe S–O bonding.',[atom('S'),atom('O',1,.59,0),atom('O',-1,.59,0)],[edge(0,1,2),edge(0,2,2)],'The drawn Lewis form is a simplified representation of delocalized bonding.'),
 'sulfur trioxide':molecule('Sulfur trioxide · SO₃','Gas-phase monomer: trigonal planar, 120°. Equivalent bonds.',[atom('S'),...Array.from({length:3},(_,i)=>atom('O',1.2*Math.cos(i*2*Math.PI/3),1.2*Math.sin(i*2*Math.PI/3),0))],[edge(0,1,2),edge(0,2,2),edge(0,3,2)],'The illustrated Lewis form is not a reaction mechanism.'),
};Object.assign(molecules,extraModels);Object.assign(aliases,{hcl:'hydrogen chloride',c2h4:'ethene',ethylene:'ethene',c2h2:'ethyne',acetylene:'ethyne',c6h6:'benzene',bf3:'boron trifluoride','nh4+':'ammonium ion',ammonium:'ammonium ion',so2:'sulfur dioxide',so3:'sulfur trioxide'});
for(const row of offlineConformers){molecules[row.key]={title:row.title,description:row.description,points:row.points.map(([symbol,x,y,z])=>atom(symbol,x,y,z)),edges:row.edges.map(([a,b,order])=>edge(a,b,order)),source:`Offline computed 3D conformer (ETKDG / ${row.force}); not experimental coordinates.`};}
Object.assign(aliases,{c2h5oh:'ethanol',ch3cooh:'acetic acid',ethanoicacid:'acetic acid',nh2conh2:'urea',ch4n2o:'urea',ch3oh:'methanol',propanol:'propan-1-ol',propanone:'acetone',ethylacetate:'ethyl acetate',benzoicacid:'benzoic acid'});
const v=(p:Point):Vec=>[p.x,p.y,p.z];const lerp=(a:Vec,b:Vec,t:number):Vec=>a.map((x,i)=>x+(b[i]-x)*t) as Vec;
export function chemistryScene(model:Model,mode:string,stage:number):Scene{const parts:Body[]=[];const spread=model.bondLesson&&mode==='Ball and stick'?1+(1-stage)*.6:1;const positions=model.points.map(p=>v(p).map(x=>x*spread) as Vec);const scaleMode=mode==='Space filling';
 if(model.ionic&&mode==='Crystal lattice'){for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)for(let k=-1;k<=1;k++){const na=(i+j+k+6)%2===0;parts.push(sphere([i*.9,j*.9,k*.9],na?.25:.36,na?'#c084fc':'#4ade80',na?'Na⁺':'Cl⁻','Alternating ions in a simplified rock salt lattice.'));}}
 else {model.points.forEach((p,i)=>{const radii:Record<string,number>={H:1.2,C:1.7,N:1.55,O:1.52,F:1.47,Cl:1.75,S:1.8,Na:2.27,P:1.8,Br:1.85,I:1.98,B:1.92,Si:2.1};const name=model.ionic&&stage>=1?(p.label==='Na'?'Na⁺':'Cl⁻'):p.label||'Atom';parts.push(sphere(positions[i],scaleMode?(model.ionic?(p.label==='Na'?1.02:1.81):(radii[p.label||'']||1.65)):(p.r||.22)*1.45,p.color||'#94a3b8',name,`Element: ${p.label||'unknown'}. Select a bond to inspect connectivity.`));});
 if(!scaleMode&&!model.ionic)for(const e of model.edges){const a=positions[e.a],b=positions[e.b];if(!a||!b)continue;const d=b.map((x,i)=>x-a[i]) as Vec;const len=Math.hypot(...d)||1;const ref:Vec=Math.abs(d[2]/len)>.9?[0,1,0]:[0,0,1];const cross:Vec=[d[1]*ref[2]-d[2]*ref[1],d[2]*ref[0]-d[0]*ref[2],d[0]*ref[1]-d[1]*ref[0]];const n=Math.hypot(...cross)||1;const order=Math.min(3,Math.max(1,e.order||1));for(let j=0;j<order;j++){const off=(j-(order-1)/2)*.17;const shift=(v:Vec)=>v.map((x,k)=>x+cross[k]/n*off) as Vec;const start=shift(lerp(a,b,.5*(1-stage))),end=shift(lerp(b,a,.5*(1-stage)));if(stage>.02){const mid=lerp(start,end,.5),r=order===1?.078:.047,label=`${model.points[e.a].label}–${model.points[e.b].label} (${order})`,info=`${order===1?'Single':order===2?'Double':'Triple'} bond in the stored connectivity.`;parts.push(tube(start,mid,r,model.points[e.a].color||'#cbd5e1',label,info),tube(mid,end,r,model.points[e.b].color||'#cbd5e1',label,info));}if(model.bondLesson&&stage<1){parts.push(sphere(shift(lerp(a,b,.12+stage*.34)),.05,'#fde047','Shared electron marker','Conceptual pair sharing, not a physical electron trajectory.'),sphere(shift(lerp(b,a,.12+stage*.34)),.05,'#fde047','Shared electron marker'));}}}
 if(model.ionic&&stage<1&&positions.length===2)parts.push(sphere(lerp(positions[0],positions[1],.12+.76*stage),.08,'#fde047','Transferred electron marker','Conceptual ionic electron transfer.'));
 if(model.title.endsWith(' atom')){const z=elements.indexOf(model.points[0]?.label||'')+1;const shells=[2,8,8,2];let remaining=z; if(z<=20&&z>0){for(let i=0;i<shells.length&&remaining>0;i++){const count=Math.min(remaining,shells[i]),r=.55+i*.36;remaining-=count;parts.push(...path(ring([0,0,0],r,'xz',48),.012,'#475569'));for(let j=0;j<count;j++)parts.push(sphere([r*Math.cos(j*2*Math.PI/count),0,r*Math.sin(j*2*Math.PI/count)],.055,'#60a5fa','Electron shell marker','Bohr-style schematic, not literal electron orbits.'));}}}
 }
 return {title:model.title,parts,description:model.description,source:model.source,detail:model.bondLesson};}
