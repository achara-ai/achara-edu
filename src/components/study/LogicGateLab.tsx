
import {useState} from "react";

type Gate="AND"|"OR"|"XOR"|"NAND"|"NOR"|"NOT";

function calculate(gate:Gate,a:boolean,b:boolean){
  switch(gate){
    case "AND":return a&&b;
    case "OR":return a||b;
    case "XOR":return a!==b;
    case "NAND":return !(a&&b);
    case "NOR":return !(a||b);
    case "NOT":return !a;
  }
}

export default function LogicGateLab(){
  const [gate,G]=useState<Gate>("AND");
  const [a,A]=useState(false);
  const [b,B]=useState(false);

  const output=calculate(gate,a,b);

  const rows=gate==="NOT"
    ?[[false,false],[true,false]]
    :[
      [false,false],[false,true],
      [true,false],[true,true]
    ];

  return <article className="glass-card rounded-2xl p-5 space-y-4">
    <h2 className="font-semibold text-xl">Digital logic laboratory</h2>

    <p className="text-sm text-muted-foreground">
      Explore Boolean logic by changing virtual inputs.
    </p>

    <div className="flex flex-wrap gap-2">
      {(["AND","OR","XOR","NAND","NOR","NOT"] as Gate[])
        .map(name=>
          <button key={name} onClick={()=>G(name)}
            className={"border rounded-lg p-2 "+
              (gate===name?"ring-2 ring-primary":"")}>
            {name}
          </button>
        )}
    </div>

    <svg viewBox="0 0 320 170"
      className="w-full max-w-md mx-auto"
      role="img" aria-label="Virtual Boolean gate">

      <path d="M35 50H105"
        stroke={a?"#4ade80":"#94a3b8"} strokeWidth="4"/>

      {gate!=="NOT"&&
        <path d="M35 115H105"
          stroke={b?"#4ade80":"#94a3b8"} strokeWidth="4"/>}

      <rect x="105" y="25" width="105" height="115"
        rx="15" fill="#8b5cf633" stroke="#a855f7"
        strokeWidth="2"/>

      <text x="157" y="89" fill="currentColor"
        textAnchor="middle" fontSize="20">{gate}</text>

      <path d="M210 82H282"
        stroke={output?"#4ade80":"#94a3b8"}
        strokeWidth="4"/>

      <circle cx="282" cy="82" r="15"
        fill={output?"#4ade80":"#475569"}/>

      <text x="12" y="54" fontSize="12"
        fill="currentColor">A</text>

      {gate!=="NOT"&&
        <text x="12" y="119" fontSize="12"
          fill="currentColor">B</text>}

      <text x="282" y="86" textAnchor="middle"
        fill="white">{Number(output)}</text>
    </svg>

    <div className="flex gap-3">
      <button onClick={()=>A(!a)}
        className="border rounded-xl p-3 flex-1">
        Input A: {Number(a)}
      </button>

      {gate!=="NOT"&&
        <button onClick={()=>B(!b)}
          className="border rounded-xl p-3 flex-1">
          Input B: {Number(b)}
        </button>}
    </div>

    <p className="text-xl font-semibold">
      Output: {Number(output)}
    </p>

    <h3 className="font-medium">Truth table</h3>

    <table className="w-full text-center text-sm">
      <thead>
        <tr>
          <th>A</th>
          {gate!=="NOT"&&<th>B</th>}
          <th>Output</th>
        </tr>
      </thead>
      <tbody>
        {rows.map(([x,y],i)=>
          <tr key={i} className={
            x===a&&(gate==="NOT"||y===b)
              ?"bg-primary/20":""
          }>
            <td className="p-2">{Number(x)}</td>
            {gate!=="NOT"&&
              <td className="p-2">{Number(y)}</td>}
            <td className="p-2">
              {Number(calculate(gate,x,y))}
            </td>
          </tr>
        )}
      </tbody>
    </table>

    <button className="border rounded-xl p-3"
      onClick={()=>window.dispatchEvent(
        new CustomEvent("achara:copilot-command",{
          detail:{
            text:`Explain the ${gate} logic gate with input A=${Number(a)} and input B=${Number(b)}. The simulated output is ${Number(output)}. Explain the Boolean logic.`
          }
        })
      )}>
      Explain with Copilot
    </button>
  </article>;
}
