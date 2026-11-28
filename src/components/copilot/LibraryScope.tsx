
import {useEffect,useState} from "react";
import {getScope,setScope} from "@/lib/personalLibrary";

export default function LibraryScope({owner}:{owner:string}){
  const [scope,S]=useState(()=>getScope(owner));

  useEffect(()=>{
    const refresh=()=>S(getScope(owner));
    refresh();
    window.addEventListener("achara:library-scope",refresh);
    return ()=>window.removeEventListener(
      "achara:library-scope",refresh
    );
  },[owner]);

  if(!scope)return null;

  return <div className="mx-3 p-2 border rounded-lg flex gap-2 items-center">
    <div className="flex-1 min-w-0 text-xs">
      <p className="text-primary">Textbook reference</p>
      <p className="truncate">{scope.name}</p>
      {scope.page&&<p>Page {scope.page}</p>}
    </div>
    <button aria-label="Disconnect reference"
      onClick={()=>setScope(owner,null)}>×</button>
  </div>;
}
