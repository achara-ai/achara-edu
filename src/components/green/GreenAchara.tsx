import {useEffect,useState,useRef} from "react";
import {Sprout,TreeDeciduous,Bookmark} from "lucide-react";
import {useAuth} from "@/contexts/AuthContext";
import {supabase} from "@/integrations/supabase/client";

type Inspection={
  health:number;
  height_cm:number|null;
  notes:string;
  inspected_at:string;
};

type Tree={
  id:string;
  user_id:string;
  milestone:number;
  status:"requested"|"planted";
  tree_id:string|null;
  species:string|null;
  planting_area:string|null;
  planted_on:string|null;
  saved:boolean;
  inspections:Inspection[];
};

type GreenState={
  owner:string;
  minutes:number;
  is_team:boolean;
  requests:Tree[];
};

const eventName="achara:green-refresh";
const button="rounded-xl bg-green-700 text-white px-4 py-2 disabled:opacity-50";
const field="w-full rounded-lg border bg-background p-2";

function useGreen(){
  const {user}=useAuth();
  const [data,D]=useState<GreenState|null>(null);
  const [error,E]=useState("");
  const [busy,B]=useState(false);

  async function request(
    action="read",
    payload:Record<string,unknown>={}
  ){
    if(!user)return false;

    try{
      const result=await supabase.rpc(
        "green_portal" as never,
        {action,payload} as never
      );

      if(result.error)throw result.error;

      D(result.data as unknown as GreenState);
      E("");
      return true;
    }catch(err){
      E(
        typeof err==="object" && err && "message" in err
          ? String(err.message)
          : "Green service unavailable"
      );
      return false;
    }
  }

  async function act(
    action:string,
    payload:Record<string,unknown>
  ){
    B(true);
    try{
      const success=await request(action,payload);
      if(success)window.dispatchEvent(new Event(eventName));
      return success;
    }finally{B(false);}
  }

  useEffect(()=>{
    D(null);E("");
    if(!user)return;
    const refresh=()=>{void request();};
    refresh();
    const timer=window.setInterval(refresh,60000);

    window.addEventListener(eventName,refresh);
    window.addEventListener("focus",refresh);

    return()=>{
      clearInterval(timer);
      window.removeEventListener(eventName,refresh);
      window.removeEventListener("focus",refresh);
    };
  },[user?.id]);

  const current=data?.owner===user?.id?data:null;

  const own=current?.requests.filter(
    r=>r.user_id===user?.id
  )||[];

  const earned=Math.floor(Number(current?.minutes||0)/12000);
  let next=1;

  while(own.some(r=>r.milestone===next))next++;

  return {data:current,own,earned,next,error,busy,act,user};
}

export function GreenMilestone(){
  const g=useGreen();
  const ref=useRef<HTMLDialogElement>(null);

  const eligible=g.earned>=g.next;

  const key=`green-dismissed:${g.user?.id}:${g.next}`;

  useEffect(()=>{
    if(eligible && !sessionStorage.getItem(key)){
      if(ref.current&&!ref.current.open)ref.current.showModal();
    }else if(ref.current?.open){
      ref.current.close();
    }
  },[eligible,key]);

  function later(){
    sessionStorage.setItem(key,"1");
    ref.current?.close();
  }

  return <dialog ref={ref}
    aria-label="Green Achara milestone"
    onCancel={later}
    className="max-w-sm w-[90%] rounded-3xl border bg-background text-foreground p-6 backdrop:bg-black/60">

    <div className="space-y-4 text-center">
      <TreeDeciduous className="w-24 h-24 text-green-500 mx-auto"/>

      <h2 className="text-xl font-serif">
        A green milestone!
      </h2>

      <p>
        You have reached a recorded {g.next*200}-hour
        learning milestone.
      </p>

      <p className="text-sm text-muted-foreground">
        Request a tree for our team to review and plant
        when resources are available.
      </p>

      <button className={button+" w-full"} disabled={g.busy}
        onClick={async()=>{
          if(await g.act("claim",{milestone:g.next})){
            ref.current?.close();
          }
        }}>
        Request to plant a tree
      </button>

      {g.error&&<p role="alert">{g.error}</p>}

      <button className="text-sm underline" onClick={later}>
        Maybe later
      </button>
    </div>
  </dialog>;
}

function TreeCard({tree,onSave,busy}:{
  tree:Tree;
  onSave:()=>void;
  busy:boolean;
}){
  const latest=tree.inspections[0];

  return <article className="rounded-2xl border p-4 space-y-3">
    <div className="flex gap-3 items-center">
      <TreeDeciduous className="text-green-500 w-10 h-10"/>
      <div>
        <h3 className="font-semibold">
          {tree.species||"Planting requested"}
        </h3>
        <p className="text-xs text-muted-foreground">
          {tree.status==="planted"
            ?"Registered tree"
            :"Awaiting team review and planting"}
        </p>
      </div>
    </div>

    {tree.tree_id&&<>
      <p className="text-xs break-all">ID: {tree.tree_id}</p>
      <p className="text-sm">Planted: {tree.planted_on}</p>
      <p className="text-sm">{tree.planting_area}</p>
    </>}

    {latest&&<>
      <div className="flex justify-between">
        <span>Team-assessed health</span>
        <strong>{latest.health}%</strong>
      </div>

      <progress max={100} value={latest.health}
        aria-label="Tree health" className="w-full accent-green-600"/>

      {latest.height_cm!==null&&
        <p>Height: {latest.height_cm} cm</p>}

      <p className="text-xs text-muted-foreground">
        Last inspected: {
          new Date(latest.inspected_at).toLocaleDateString()
        }
      </p>

      <details>
        <summary className="cursor-pointer">Inspection history</summary>
        {tree.inspections.map((i,n)=>
          <div key={n} className="border-b py-2 text-sm">
            <p>{new Date(i.inspected_at).toLocaleDateString()}
              {" · "}{i.health}%</p>
            <p>{i.notes}</p>
          </div>
        )}
      </details>
    </>}

    {tree.tree_id&&<button className={button}
      disabled={busy||tree.saved} onClick={onSave}>
      {tree.saved?"Saved to My Garden":"Save to My Garden"}
    </button>}
  </article>;
}

export default function GreenAchara(){
  const g=useGreen();
  const [id,I]=useState("");

  if(!g.user)return null;

  const hours=Number(g.data?.minutes||0)/60;

  return <section className="glass-card rounded-2xl p-5 space-y-5">

    <header className="relative overflow-hidden rounded-3xl border border-emerald-400/25 bg-gradient-to-br from-[#071f1a] via-[#123a2a] to-[#16352b] p-6 sm:p-8 text-white">
      <div aria-hidden="true" className="absolute -right-8 -top-8 h-48 w-48 rounded-full bg-emerald-400/10 blur-3xl"/>
      <div className="relative flex items-center gap-2 text-xs font-semibold tracking-widest text-emerald-200"><Sprout className="w-5 h-5"/> GREEN ĀCHĀRA</div>
      <div className="relative grid sm:grid-cols-[1fr_140px] items-center gap-4 mt-5">
        <div><h2 className="font-serif text-2xl sm:text-3xl leading-tight">Complete 200 hours of study to plant a tree and help save the environment.</h2>
        <p className="mt-3 text-sm text-emerald-100/80">Learn at your own pace. Every completed study session contributes to your next planting milestone.</p></div>
        <svg aria-hidden="true" viewBox="0 0 160 160" className="w-32 mx-auto sm:w-full">
          <defs><radialGradient id="greenAura"><stop stopColor="#a7f3d0" stopOpacity=".25"/><stop offset="1" stopColor="#34d399" stopOpacity="0"/></radialGradient></defs>
          <circle cx="80" cy="75" r="75" fill="url(#greenAura)"/>
          <ellipse cx="80" cy="142" rx="52" ry="9" fill="#047857"/>
          <path d="M80 140V65M80 108L48 80M80 99L108 68" stroke="#b9926c" strokeWidth="9" strokeLinecap="round" fill="none"/>
          <g fill="#34d399"><circle cx="48" cy="69" r="26"/><circle cx="109" cy="63" r="28"/><circle cx="80" cy="38" r="35"/></g>
          <g fill="#a7f3d0" opacity=".75"><circle cx="66" cy="31" r="15"/><circle cx="36" cy="62" r="12"/><circle cx="105" cy="50" r="14"/></g>
        </svg>
      </div>
      <p className="relative mt-4 text-xs text-emerald-100/75">Planting requests are fulfilled by the team after verification and subject to available resources.</p>
    </header>

    {g.error&&<p role="alert" className="text-destructive">
      {g.error}
    </p>}

    {!g.data?<p>Loading green dashboard...</p>:<>
      <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/5 p-5 space-y-3">
        <div className="flex items-end justify-between gap-2"><div><p className="text-xs uppercase tracking-wider text-muted-foreground">Next planting request</p><strong className="text-3xl">{Math.min(200,Math.max(0,hours-(g.next-1)*200)).toFixed(1)}</strong><span className="text-muted-foreground"> / 200 h</span></div><span className="text-xs text-emerald-600 dark:text-emerald-300">Milestone {g.next}</span></div>
        <progress aria-label="Study progress toward next planting request" className="w-full h-3 accent-emerald-600" value={Math.min(200,Math.max(0,hours-(g.next-1)*200))} max={200}/>
        <p className="text-sm text-muted-foreground">{g.earned>=g.next?"Milestone reached — request planting when ready.":`${Math.max(0,g.next*200-hours).toFixed(1)} hours remaining at your own pace.`}</p>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {[{label:"Recorded study hours",value:hours.toFixed(1)},{label:"Milestones reached",value:g.earned},{label:"Confirmed planted trees",value:g.own.filter(t=>t.status==="planted").length}].map(item=><div key={item.label} className="rounded-xl border bg-background/70 p-3"><strong className="text-xl">{item.value}</strong><p className="text-xs text-muted-foreground">{item.label}</p></div>)}
        </div>
      </div>

      {g.earned>=g.next&&
        <button className={button} disabled={g.busy}
          onClick={()=>void g.act("claim",{milestone:g.next})}>
          Request planting
        </button>
      }

      <h3 className="font-semibold">My planting requests</h3>

      {!g.own.some(t=>!t.saved)&&<p className="text-sm text-muted-foreground">No active planting requests yet.</p>}
      {g.own.filter(t=>!t.saved).map(t=>
        <TreeCard key={t.id} tree={t} busy={g.busy}
          onSave={()=>void g.act("save",{tree_id:t.tree_id})}/>
      )}

      <h3 className="font-semibold flex gap-2">
        <Bookmark className="w-5 h-5"/> My Garden
      </h3>

      <form className="space-y-2" onSubmit={e=>{
        e.preventDefault();
        void g.act("save",{tree_id:id});
      }}>
        <input className={field} value={id}
          onChange={e=>I(e.target.value)}
          aria-label="Tree ID"
          placeholder="Enter your assigned tree ID" required/>
        <button className={button} disabled={g.busy}>
          Save tree ID
        </button>
      </form>

      {!g.own.some(t=>t.saved)&&<p className="text-sm text-muted-foreground">Your saved trees will appear here after planting and assignment.</p>}
      {g.own.filter(t=>t.saved).map(t=>
        <TreeCard key={t.id} tree={t} busy={g.busy}
          onSave={()=>{}}/>
      )}

      {g.data.is_team&&
        <div className="space-y-4 border-t pt-4">
          <h3 className="font-semibold">
            Technical team · Planting inbox
          </h3>

          <p>{g.data.requests.filter(
            t=>t.status==="requested"
          ).length} pending planting requests</p>

          {g.data.requests.map(t=>
            <form key={t.id}
              className="border rounded-xl p-3 space-y-2"
              onSubmit={e=>{
                e.preventDefault();

                const f=new FormData(e.currentTarget);

                void g.act(
                  t.status==="requested"?"plant":"inspect",
                  {
                    ...Object.fromEntries(f.entries()),
                    id:t.id
                  }
                );
              }}>

              <p className="font-medium">
                {t.species||"New planting request"}
              </p>

              <p className="text-xs break-all">
                Request: {t.id}
              </p>

              {t.status==="requested"&&<>
                <input name="species" className={field}
                  placeholder="Tree species" required/>
                <input name="area" className={field}
                  placeholder="General planting area"/>
                <label className="block text-sm">
                  Actual planting date
                  <input name="planted_on" type="date"
                    className={field} required/>
                </label>
              </>}

              <label className="block text-sm">
                Assessed health (0–100)
                <input name="health" className={field}
                  type="number" min={0} max={100} required/>
              </label>

              <input name="height_cm" className={field}
                type="number" min={0} step="0.1"
                placeholder="Measured height (cm), optional"/>

              <textarea name="notes" className={field}
                placeholder="Actual inspection observations"
                maxLength={1000} required/>

              <button className={button} disabled={g.busy}>
                {t.status==="requested"
                  ?"Confirm actual planting"
                  :"Record health inspection"}
              </button>
            </form>
          )}
        </div>
      }
    </>}

    <p className="text-xs text-muted-foreground">
      Study totals are provisional. Planting is subject to
      team verification, resources and suitable planting sites.
      Health scores are human assessments, not live sensor
      measurements. Learn at your own pace.
    </p>
  </section>;
}
