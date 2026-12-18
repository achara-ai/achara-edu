
import {useEffect,useRef,useState} from "react";
import {useAuth} from "@/contexts/AuthContext";
import {toast} from "sonner";
import {BookOpen,Upload,Trash2} from "lucide-react";
import {
  listBooks,saveBook,removeBook,getScope,setScope,
  chunkPage,type LibraryBook
} from "@/lib/personalLibrary";
import {importLibraryFile} from "@/lib/libraryImport";

const button="border rounded-xl px-3 py-2 text-sm";

export default function PersonalLibrary(){
  const {user}=useAuth();
  return user
    ?<Library key={user.id} owner={user.id}/>
    :<p>Sign in to use your library.</p>;
}

function Library({owner}:{owner:string}){
  const [books,B]=useState<LibraryBook[]>([]);
  const [scope,S]=useState(()=>getScope(owner));
  const [busy,L]=useState(false);
  const [progress,P]=useState("");
  const [preview,V]=useState("");
  const [page,N]=useState(1);
  const [search,setSearch]=useState(''),[sort,setSort]=useState('recent');

  const input=useRef<HTMLInputElement>(null);
  const lock=useRef(false);

  async function refresh(){
    B((await listBooks(owner)).sort((a,b)=>b.created-a.created));
  }

  useEffect(()=>{
    void refresh().catch(()=>toast.error("Library unavailable"));

    const change=()=>S(getScope(owner));
    window.addEventListener("achara:library-scope",change);
    return ()=>window.removeEventListener(
      "achara:library-scope",change
    );
  },[owner]);

  async function upload(files:File[]){
    if(lock.current)return;
    lock.current=true;L(true);

    try{
      let count=(await listBooks(owner)).length;

      for(const file of files){
        if(count>=10){
          toast.error("Library limit: 10 documents");
          break;
        }

        try{
          await saveBook(await importLibraryFile(file,owner,P));
          count++;
          toast.success("Document ready: "+file.name);
          await refresh();
        }catch(e){
          toast.error(e instanceof Error?e.message:"Import failed");
        }
      }
    }catch{
      toast.error("Library storage unavailable");
    }finally{
      lock.current=false;L(false);P("");
    }
  }

  async function importNotes(){
    if(lock.current)return;
    lock.current=true;L(true);

    try{
      const old=JSON.parse(localStorage.getItem(
        "achara-courses-v35:"+owner
      )||"[]");

      const existing=await listBooks(owner);
      let count=existing.length;

      for(const course of Array.isArray(old)?old:[]){
        if(count>=10)break;
        if(course.id==="cyber-basics")continue;

        const id=owner+":legacy:"+course.id;
        if(existing.some(b=>b.id===id))continue;

        const lessons=Array.isArray(course.lessons)?course.lessons:[];
        const chunks=lessons.flatMap((l:any,i:number)=>
          chunkPage(i+1,String(l.title||"")+"\n"+String(l.notes||""))
        );

        if(!chunks.length)continue;

        await saveBook({
          id,owner,name:String(course.title||"Notes"),
          kind:"notes",pages:lessons.length,
          readablePages:new Set(chunks.map(c=>c.page)).size,
          created:Date.now(),chunks
        });

        count++;
      }

      await refresh();
      toast.success("Existing notes imported");
    }catch{
      toast.error("Could not import existing notes");
    }finally{
      lock.current=false;L(false);
    }
  }

  return <section className="space-y-4">
    <p className="text-sm text-muted-foreground">
      Upload textbooks and notes, then select a reference
      for Copilot to explain in your chosen language.
    </p>

    <div className="glass-card border border-dashed rounded-2xl p-6 text-center space-y-3"
      onDragOver={e=>e.preventDefault()}
      onDrop={e=>{
        e.preventDefault();
        void upload(Array.from(e.dataTransfer.files));
      }}>

      <Upload className="w-8 h-8 mx-auto text-primary"/>
      <h2 className="font-semibold">Upload study materials</h2>
      <p className="text-xs text-muted-foreground">
        PDF, TXT, Markdown · 150 MB per file
      </p>

      <input ref={input} type="file" multiple
        accept=".pdf,.txt,.md" className="hidden"
        onChange={e=>{
          const files=Array.from(e.target.files||[]);
          e.target.value="";
          void upload(files);
        }}/>

      <button disabled={busy}
        className="bg-primary text-primary-foreground rounded-xl px-4 py-2"
        onClick={()=>input.current?.click()}>
        {busy?"Importing…":"Choose files"}
      </button>

      {progress&&<p role="status">{progress}</p>}
    </div>

    <button disabled={busy} className={button}
      onClick={()=>void importNotes()}>
      Import my existing personal notes
    </button>

    <p className="text-xs text-muted-foreground">
      Documents are indexed on this device. Relevant excerpts
      are sent to the AI service when you use a selected
      reference. Only upload material you have permission to use.
    </p>

    {scope&&<div className="border border-primary/40 rounded-xl p-3">
      <strong>Active reference: {scope.name}</strong>
      {scope.page&&<p>Page {scope.page}</p>}
      <button className={button+" mt-2"}
        onClick={()=>setScope(owner,null)}>
        Disconnect reference
      </button>
    </div>}

    <div className="flex flex-wrap gap-2 items-center"><h2 className="font-semibold flex-1">My documents ({books.length}/10)</h2><select aria-label="Sort documents" className="border bg-background rounded-lg p-2 text-sm" value={sort} onChange={e=>setSort(e.target.value)}><option value="recent">Recent</option><option value="az">A–Z</option></select></div>{books.length>0&&<input aria-label="Search documents" className="w-full border rounded-xl p-3 bg-background text-sm" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search your library"/>}

    {books.length===0&&
      <p className="text-sm text-muted-foreground">
        Your library is empty.
      </p>}

    {books.filter(b=>b.name.toLowerCase().includes(search.toLowerCase())).sort((a,b)=>sort==='az'?a.name.localeCompare(b.name):b.created-a.created).map(book=>
      <article key={book.id}
        className="glass-card rounded-2xl p-4 space-y-3">

        <div className="flex items-center gap-3">
          <BookOpen className="w-6 h-6 shrink-0 text-primary"/>
          <div className="min-w-0 flex-1">
            <strong className="break-words">{book.name}</strong>
            <p className="text-xs text-muted-foreground">
              {book.readablePages}/{book.pages} readable pages or sections
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button className={button}
            onClick={()=>{
              setScope(owner,{id:book.id,name:book.name});
              toast.success("Reference selected. Ask Copilot.");
            }}>
            {scope?.id===book.id?"Reference selected":"Use in Copilot"}
          </button>

          <button className={button}
            onClick={()=>{
              V(preview===book.id?"":book.id);N(1);
            }}>
            {preview===book.id?"Close preview":"Preview"}
          </button>

          <button className={button}
            aria-label="Delete document"
            onClick={async()=>{
              if(!confirm("Remove this document from the library?"))return;
              try{
                await removeBook(owner,book.id);
                await refresh();
              }catch{toast.error("Could not remove document");}
            }}>
            <Trash2 className="w-4 h-4"/>
          </button>
        </div>

        {preview===book.id&&
          <div className="border-t pt-3 space-y-3">
            <label className="block">
              Page or section
              <input type="number" min="1" max={book.pages}
                value={page}
                className="block w-full border bg-background rounded-lg p-2"
                onChange={e=>N(Math.max(1,Math.min(
                  book.pages,Math.floor(+e.target.value)||1
                )))}/>
            </label>

            <div className="max-h-60 overflow-y-auto text-sm space-y-2">
              {book.chunks.filter(c=>c.page===page).map((c,i)=>
                <p key={i}>{c.text}</p>
              )}
              {!book.chunks.some(c=>c.page===page)&&
                <p>No readable text on this page.</p>}
            </div>

            <button className={button}
              onClick={()=>{
                setScope(owner,{
                  id:book.id,name:book.name,page
                });
                toast.success("Page selected. Ask Copilot to explain it.");
              }}>
              Explain this page with Copilot
            </button>
          </div>}
      </article>
    )}
  </section>;
}
