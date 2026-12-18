export type SelectedEquation={value:'linear'|'quadratic'|'sin'|'cos';a:number;b:number};
export function selectedEquation(raw:string):SelectedEquation|null{
 const s=raw.toLowerCase().replace(/\s+/g,'').replace(/−/g,'-').replace(/²/g,'^2').replace(/(?<=\d)\*(?=x|sin|cos)/g,'');
 if(s.length>80||!s.startsWith('y='))return null;
 const num='[+-]?(?:\\d+(?:\\.\\d+)?|\\.\\d+)';
 const coef=(v:string)=>v===''||v==='+'?1:v==='-'?-1:Number(v);
 const poly=s.match(new RegExp('^y=('+num+'|[+-]?)x(\\^2)?('+num+')?$'));
 const trig=s.match(new RegExp('^y=('+num+'|[+-]?)(sin|cos)\\(('+num+'|[+-]?)x\\)$'));
 const signed=(v:string|undefined)=>!v||/^[+-]/.test(v);
 let r:SelectedEquation|null=null;
 if(poly&&signed(poly[3]))r={value:poly[2]?'quadratic':'linear',a:coef(poly[1]),b:Number(poly[3]||0)};
 else if(trig)r={value:trig[2] as 'sin'|'cos',a:coef(trig[1]),b:coef(trig[3])};
 return r&&Number.isFinite(r.a)&&Number.isFinite(r.b)&&Math.abs(r.a)<=100&&Math.abs(r.b)<=100?r:null;
}
