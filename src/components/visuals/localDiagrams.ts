import type {VisualImage} from './VisualSearch';
export function localDiagram(id:string):VisualImage|null {
 if(!['binary-search','linear-search','heart'].includes(id))return null;
 const c=document.createElement('canvas');c.width=800;c.height=440;const x=c.getContext('2d');if(!x)return null;
 x.fillStyle='#f8fafc';x.fillRect(0,0,800,440);x.fillStyle='#172238';x.font='bold 30px sans-serif';
 const title=id==='heart'?'Heart: blood flow (schematic)':id==='binary-search'?'Binary search: sorted array':'Linear search: sequential checks';x.fillText(title,30,45);x.font='20px sans-serif';
 if(id==='heart'){
 const boxes=[['Body',40,100],['Right atrium',270,100],['Right ventricle',530,100],['Lungs',530,290],['Left atrium',270,290],['Left ventricle',40,290]] as const;
 boxes.forEach(([label,a,b],i)=>{x.fillStyle=i<3?'#dbeafe':'#fee2e2';x.fillRect(a,b,220,62);x.fillStyle='#172238';x.fillText(label,a+12,b+38)});
 const arrow=(a:number,b:number,d:number,e:number)=>{x.strokeStyle='#475569';x.fillStyle='#475569';x.lineWidth=3;x.beginPath();x.moveTo(a,b);x.lineTo(d,e);x.stroke();const t=Math.atan2(e-b,d-a);x.beginPath();x.moveTo(d,e);x.lineTo(d-12*Math.cos(t-.45),e-12*Math.sin(t-.45));x.lineTo(d-12*Math.cos(t+.45),e-12*Math.sin(t+.45));x.fill()};
 arrow(260,131,270,131);arrow(490,131,530,131);arrow(640,162,640,290);arrow(530,321,490,321);arrow(270,321,260,321);arrow(150,290,150,162);x.fillText('Blue: oxygen-poor route   Red: oxygen-rich route',30,405);
 }else{const vals=[2,5,8,12,16,23,38];const steps=id==='binary-search'?[3,5,4]:[0,1,2,3,4];x.fillText('Target: 16',30,80);steps.forEach((idx,row)=>{const y=100+row*61;vals.forEach((v,i)=>{x.fillStyle=i===idx?(v===16?'#a7f3d0':'#ddd6fe'):'#e2e8f0';x.fillRect(30+i*70,y,62,45);x.fillStyle='#172238';x.fillText(String(v),46+i*70,y+29)});x.fillText(idx===4?'Found':id==='binary-search'?(idx===3?'Search right':'Search left'):'Next item',535,y+29)});}
 return {title,creator:'ĀCHĀRA original teaching diagram',license:'cc0',source:'Built-in schematic',mime:'image/png',base64:c.toDataURL('image/png').split(',')[1]};
}
