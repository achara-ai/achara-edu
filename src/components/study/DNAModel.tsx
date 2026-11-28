
import {useState} from "react";

const bases=["A","G","T","C","A","C","G","T"];
const complement:Record<string,string>={
  A:"T",T:"A",G:"C",C:"G"
};

const colors:Record<string,string>={
  A:"#38bdf8",T:"#f472b6",
  G:"#34d399",C:"#fbbf24"
};

export default function DNAModel(){
  const [angle,setAngle]=useState(0);
  const [labels,setLabels]=useState(true);

  const rotation=angle*Math.PI/180;
  const count=24;

  function point(i:number,strand:number){
    const theta=i*Math.PI/5+strand*Math.PI+rotation;

    const x=Math.cos(theta)*65;
    const z=Math.sin(theta)*65;
    const y=36+i*12;

    const scale=280/(280-z);

    return {
      x:180+x*scale,
      y:180+(y-180)*scale,
      z
    };
  }

  const pairs=Array.from({length:count},(_,i)=>{
    const a=point(i,0);
    const b=point(i,1);
    const base=bases[i%bases.length];

    return {a,b,base,i};
  });

  const segments=pairs.flatMap(({i})=>{
    if(i===count-1)return [];

    return [0,1].map(strand=>{
      const a=point(i,strand);
      const b=point(i+1,strand);

      return {a,b,strand,i,z:(a.z+b.z)/2};
    });
  }).sort((a,b)=>a.z-b.z);

  const atoms=pairs.flatMap(pair=>[
    {...pair.a,base:pair.base,id:pair.i+"a"},
    {...pair.b,base:complement[pair.base],id:pair.i+"b"}
  ]).sort((a,b)=>a.z-b.z);

  return <article className="glass-card rounded-2xl p-5 space-y-4">
    <h2 className="font-semibold text-xl">DNA double helix</h2>

    <p className="text-sm text-muted-foreground">
      Rotate this mathematical 3D projection to explore complementary
      base pairing and the two DNA backbones.
    </p>

    <svg viewBox="0 0 360 360"
      className="w-full max-w-md mx-auto"
      role="img"
      aria-label="Rotatable schematic DNA double helix">

      {pairs.map(({a,b,i})=>
        <line key={i}
          x1={a.x} y1={a.y}
          x2={b.x} y2={b.y}
          stroke="#94a3b8" strokeWidth="2"
          strokeDasharray="3 3"/>)}

      {segments.map(({a,b,strand,i,z})=>
        <line key={strand+"-"+i}
          x1={a.x} y1={a.y}
          x2={b.x} y2={b.y}
          stroke={strand?"#f472b6":"#8b5cf6"}
          strokeWidth={4+z/50}
          strokeLinecap="round"/>)}

      {atoms.map(atom=>
        <g key={atom.id}>
          <circle cx={atom.x} cy={atom.y}
            r={6+atom.z/35}
            fill={colors[atom.base]}/>

          {labels&&
            <text x={atom.x} y={atom.y+3}
              fontSize="8" textAnchor="middle"
              fill="#111827">
              {atom.base}
            </text>}
        </g>)}
    </svg>

    <label className="block">
      Rotation: {angle}°
      <input type="range" min="0" max="360"
        value={angle} className="w-full"
        onChange={e=>setAngle(+e.target.value)}/>
    </label>

    <div className="flex gap-2">
      <button className="border rounded-lg p-2"
        onClick={()=>setAngle(0)}>Reset view</button>
      <button className="border rounded-lg p-2"
        onClick={()=>setLabels(v=>!v)}>
        {labels?"Hide labels":"Show labels"}
      </button>
    </div>

    <div className="grid grid-cols-2 gap-2 text-sm">
      {Object.entries(colors).map(([base,color])=>
        <p key={base}>
          <span style={{color}}>●</span>
          {" "+base+" — "+({
            A:"Adenine",T:"Thymine",
            G:"Guanine",C:"Cytosine"
          } as Record<string,string>)[base]}
        </p>)}
    </div>

    <p className="text-sm">
      Adenine pairs with thymine. Guanine pairs with cytosine.
      The sugar-phosphate backbones form the outside of the helix.
    </p>

    <p className="text-xs text-muted-foreground">
      This is an original educational schematic, not a molecular-scale
      structural model. It requires no external assets or API credits.
    </p>
  </article>;
}
