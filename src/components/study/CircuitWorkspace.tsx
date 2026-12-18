
import {useEffect,useMemo,useState} from "react";

type Resistor={
  id:number;
  a:number;
  b:number;
  resistance:number;
};

const nodes=[
  {x:45,y:170,name:"Ground"},
  {x:45,y:35,name:"Source"},
  {x:155,y:35,name:"Node A"},
  {x:255,y:100,name:"Node B"},
  {x:155,y:170,name:"Node C"}
];

// Ideal DC virtual network. Nodal analysis.
// No physical wiring instructions.
function solve(edges:Resistor[],voltage:number){
  const connected=new Set<number>([0,1]);

  let changed=true;
  while(changed){
    changed=false;
    for(const e of edges){
      if(connected.has(e.a)&&!connected.has(e.b)){
        connected.add(e.b);changed=true;
      }
      if(connected.has(e.b)&&!connected.has(e.a)){
        connected.add(e.a);changed=true;
      }
    }
  }

  const unknown=[...connected].filter(n=>n!==0&&n!==1);
  const n=unknown.length;
  const values:Record<number,number>={0:0,1:voltage};

  const matrix=Array.from({length:n},
    ()=>Array(n+1).fill(0) as number[]);

  for(let i=0;i<n;i++){
    const node=unknown[i];

    for(const e of edges){
      if(e.a!==node&&e.b!==node)continue;

      const other=e.a===node?e.b:e.a;
      const g=1/e.resistance;

      matrix[i][i]+=g;

      if(other===0||other===1){
        matrix[i][n]+=g*values[other];
      }else{
        const j=unknown.indexOf(other);
        if(j>=0)matrix[i][j]-=g;
      }
    }
  }

  for(let i=0;i<n;i++){
    let pivot=i;

    for(let j=i+1;j<n;j++){
      if(Math.abs(matrix[j][i])>Math.abs(matrix[pivot][i])){
        pivot=j;
      }
    }

    if(Math.abs(matrix[pivot][i])<1e-12)return null;

    [matrix[i],matrix[pivot]]=[matrix[pivot],matrix[i]];

    const divisor=matrix[i][i];

    for(let k=i;k<=n;k++)matrix[i][k]/=divisor;

    for(let j=0;j<n;j++){
      if(j===i)continue;

      const factor=matrix[j][i];

      for(let k=i;k<=n;k++){
        matrix[j][k]-=factor*matrix[i][k];
      }
    }
  }

  unknown.forEach((node,i)=>values[node]=matrix[i][n]);

  let sourceCurrent=0;

  const currents=edges.map(e=>{
    if(!(e.a in values)||!(e.b in values))return null;

    const current=(values[e.a]-values[e.b])/e.resistance;

    if(e.a===1)sourceCurrent+=current;
    if(e.b===1)sourceCurrent-=current;

    return current;
  });

  return {values,currents,sourceCurrent};
}

export default function CircuitWorkspace(){
  const [voltage,V]=useState(6);
  const [tested,setTested]=useState(false);
  const [edges,E]=useState<Resistor[]>([
    {id:1,a:1,b:2,resistance:100},
    {id:2,a:2,b:0,resistance:220}
  ]);

  const [a,A]=useState(1);
  const [b,B]=useState(3);
  const [resistance,R]=useState(100);

  const solution=useMemo(
    ()=>solve(edges,voltage),[edges,voltage]
  );


  useEffect(()=>setTested(false),[edges,voltage]);

  function loadPreset(kind:string){
    setTested(false);

    if(kind==="series"){
      E([
        {id:1,a:1,b:2,resistance:100},
        {id:2,a:2,b:0,resistance:220}
      ]);
    }else if(kind==="parallel"){
      E([
        {id:1,a:1,b:0,resistance:100},
        {id:2,a:1,b:0,resistance:220}
      ]);
    }else if(kind==="open"){
      E([{id:1,a:1,b:2,resistance:100}]);
    }else{
      E([]);
    }
  }

  const hasCurrent=!!solution&&
    solution.sourceCurrent>1e-9;

  const inactive=solution?.currents.filter(
    current=>current===null||Math.abs(current)<1e-9
  ).length||0;

  function add(){
    if(a===b||edges.length>=12)return;

    E(old=>[...old,{
      id:Date.now(),
      a,b,
      resistance:Math.max(10,Math.min(1000,resistance||100))
    }]);
  }

  return <section className="glass-card rounded-2xl p-3 space-y-3">
    <h2 className="font-serif text-2xl">Virtual circuit laboratory</h2>

    <p className="text-sm text-muted-foreground">
      Create an ideal resistor network by connecting virtual nodes.
      This is a learning simulation, not real-world wiring guidance.
    </p>


    <details className="rounded-xl border p-2"><summary className="cursor-pointer text-sm font-semibold">Experiment gallery</summary>

    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2">
      {[
        ["series","Series network","Two sequential loads"],
        ["parallel","Parallel network","Independent branches"],
        ["open","Open circuit","Explore an incomplete path"],
        ["empty","Blank workspace","Design a virtual network"]
      ].map(([id,title,description])=>
        <button key={id} onClick={()=>loadPreset(id)}
          className="glass-card rounded-xl p-3 text-left border">

          <svg viewBox="0 0 140 75"
            className="w-full h-20">
            <g fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M15 15 H125 V60 H15 V15"/>
              {id==="series"&&
                <path d="M30 15l8 -5 8 10 8 -10 8 5 M72 15l8 -5 8 10 8 -10 8 5"/>}
              {id==="parallel"&&
                <path d="M30 15V60M110 15V60M30 36H110"/>}
              {id==="open"&&
                <path d="M55 35l25 -18"/>}
            </g>
          </svg>

          <strong className="text-sm">{title}</strong>
          <p className="text-xs text-muted-foreground">
            {description}
          </p>
        </button>
      )}
    </div></details>

    <svg viewBox="0 0 310 210"
      className="w-full max-w-lg max-h-[260px] mx-auto"
      role="img" aria-label="Virtual circuit network">

      <path d="M45 35 V170" stroke="currentColor"
        strokeDasharray="5 5" fill="none"/>

      {edges.map(e=>
        <line key={e.id}
          x1={nodes[e.a].x} y1={nodes[e.a].y}
          x2={nodes[e.b].x} y2={nodes[e.b].y}
          stroke="#a855f7" strokeWidth="3"/>
      )}

      {nodes.map((node,i)=>
        <g key={i}>
          <circle cx={node.x} cy={node.y}
            r="8" fill="#a855f7"/>
          <text x={node.x+10} y={node.y+16}
            fontSize="10" fill="currentColor">
            {node.name}
          </text>
        </g>
      )}
    </svg>

    <label className="block">
      Virtual voltage: {voltage} V
      <input type="range" min="1" max="12"
        value={voltage} onChange={e=>V(+e.target.value)}
        className="w-full"/>
    </label>

    <div className="grid grid-cols-2 gap-2">
      <label>From
        <select className="block w-full border rounded-lg bg-background p-2"
          value={a} onChange={e=>A(+e.target.value)}>
          {nodes.map((n,i)=>
            <option key={i} value={i}>{n.name}</option>
          )}
        </select>
      </label>
      <label>To
        <select className="block w-full border rounded-lg bg-background p-2"
          value={b} onChange={e=>B(+e.target.value)}>
          {nodes.map((n,i)=>
            <option key={i} value={i}>{n.name}</option>
          )}
        </select>
      </label>
    </div>

    <label className="block">
      Resistance: {resistance} Ω
      <input type="range" min="10" max="1000" step="10"
        value={resistance}
        onChange={e=>R(+e.target.value)}
        className="w-full"/>
    </label>

    <button disabled={a===b||edges.length>=12}
      className="bg-primary text-primary-foreground rounded-xl p-3 disabled:opacity-40"
      onClick={add}>Add virtual resistor</button>

    {edges.map((e,i)=>
      <div key={e.id} className="border rounded-xl p-3">
        <p>{nodes[e.a].name} → {nodes[e.b].name}</p>
        <label className="block text-sm">Resistance (Ω)<input type="number" min={10} max={1000} value={e.resistance} onChange={ev=>{const n=Number(ev.target.value);if(Number.isFinite(n))E(old=>old.map(x=>x.id===e.id?{...x,resistance:Math.max(10,Math.min(1000,n))}:x))}} className="ml-2 w-24 rounded border bg-background p-1"/></label>
        {(["a","b"] as const).map(end=><label key={end} className="block text-sm">Terminal {end.toUpperCase()} <select value={e[end]} className="rounded border bg-background p-1" onChange={ev=>{const n=Number(ev.target.value);E(old=>old.map(x=>x.id===e.id?{...x,[end]:n}:x))}}>{nodes.map((node,n)=><option key={n} value={n} disabled={n===e[end==="a"?"b":"a"]}>{node.name}</option>)}</select></label>)}
        <p className="text-sm">
          {solution?.currents[i]==null
            ?"Floating component"
            :((solution.currents[i]||0)*1000).toFixed(3)+" mA"}
        </p>
        <button className="text-xs text-destructive mt-2"
          onClick={()=>E(old=>old.filter(x=>x.id!==e.id))}>
          Remove component
        </button>
      </div>
    )}


    <button className="w-full bg-primary text-primary-foreground rounded-xl p-3"
      onClick={()=>setTested(true)}>
      Confirm and test virtual circuit
    </button>

    {tested&&
      <div role="status" className="border rounded-xl p-4 space-y-2">
        <strong>
          {hasCurrent
            ?inactive?"Current flows; inspect inactive branches"
              :"PASS — current flows through the ideal network"
            :"NO CURRENT — open or incomplete network"}
        </strong>

        <p className="text-sm">
          {!hasCurrent
            ?"Compare the virtual network with the working series preset. An ideal closed path is required for source current."
            :inactive
              ?"Some branches have no current or are floating. Zero current can also be valid in balanced networks."
              :"The solver found a conducting path and calculated its current. This verifies the ideal model only."}
        </p>

        <button className="border rounded-lg p-2 text-sm"
          onClick={()=>window.dispatchEvent(
            new CustomEvent("achara:copilot-command",{
              detail:{
                text:"Explain this ideal virtual resistor network test: "+
                  JSON.stringify({voltage,edges,solution,hasCurrent,inactive})+
                  ". Compare with a working ideal series or parallel model. "+
                  "Keep the explanation within virtual simulation."
              }
            })
          )}>
          Explain test result with Copilot
        </button>
      </div>}

    <div className="rounded-xl border p-4 space-y-2">
      <h3 className="font-semibold">Simulation results</h3>

      {solution?<>
        <p>
          Source current:
          {" "+(solution.sourceCurrent*1000).toFixed(3)} mA
        </p>
        <p>
          Equivalent resistance:
          {" "+(solution.sourceCurrent>1e-9
            ?(voltage/solution.sourceCurrent).toFixed(2)+" Ω"
            :"Open circuit")}
        </p>
        {Object.entries(solution.values).map(([id,value])=>
          <p className="text-sm" key={id}>
            {nodes[Number(id)].name}: {value.toFixed(3)} V
          </p>
        )}
        <button className="border rounded-xl p-3"
          onClick={()=>window.dispatchEvent(
            new CustomEvent("achara:copilot-command",{
              detail:{
                text:"Explain these ideal virtual circuit results. "+
                  JSON.stringify({voltage,edges,solution})+
                  ". Explain Ohm's law and current conservation."
              }
            })
          )}>
          Ask Copilot to explain results
        </button>
      </>:<p>Unable to solve this network.</p>}
    </div>
  </section>
}
