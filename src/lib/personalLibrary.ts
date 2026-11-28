
import {supabase} from "@/integrations/supabase/client";

export type LibraryChunk={page:number;text:string};

export type LibraryBook={
  id:string;owner:string;name:string;
  kind:"pdf"|"notes";
  pages:number;readablePages:number;created:number;
  chunks:LibraryChunk[];
};

export type LibraryScope={
  id:string;name:string;page?:number;
};

async function db():Promise<IDBDatabase>{
  return new Promise((resolve,reject)=>{
    const req=indexedDB.open("achara-personal-library-v1",1);

    req.onupgradeneeded=()=>{
      const store=req.result.createObjectStore(
        "books",{keyPath:"id"}
      );
      store.createIndex("owner","owner");
    };

    req.onsuccess=()=>resolve(req.result);
    req.onerror=()=>reject(req.error);
  });
}

async function operation<T>(
  mode:IDBTransactionMode,
  fn:(store:IDBObjectStore)=>IDBRequest<T>
):Promise<T>{
  const database=await db();

  return new Promise((resolve,reject)=>{
    const tx=database.transaction("books",mode);
    const req=fn(tx.objectStore("books"));
    let result:T;

    req.onsuccess=()=>{result=req.result;};
    tx.oncomplete=()=>{
      database.close();
      resolve(result);
    };

    tx.onabort=()=>{
      database.close();
      reject(tx.error||new Error("Library storage failed"));
    };

    tx.onerror=()=>{
      database.close();
      reject(tx.error);
    };
  });
}

export async function listBooks(owner:string){
  if(!owner)return [];
  return operation<LibraryBook[]>(
    "readonly",s=>s.index("owner").getAll(owner)
  );
}

export async function readBook(owner:string,id:string){
  const book=await operation<LibraryBook|undefined>(
    "readonly",s=>s.get(id)
  );
  return book?.owner===owner?book:undefined;
}

export async function saveBook(book:LibraryBook){
  await operation("readwrite",s=>s.put(book));
}

export async function removeBook(owner:string,id:string){
  if(!await readBook(owner,id))return;
  await operation("readwrite",s=>s.delete(id));
  if(getScope(owner)?.id===id)setScope(owner,null);
}

export function getScope(owner:string):LibraryScope|null{
  try{
    return JSON.parse(sessionStorage.getItem(
      "achara-library-scope:"+owner
    )||"null");
  }catch{return null;}
}

export function setScope(owner:string,scope:LibraryScope|null){
  const key="achara-library-scope:"+owner;
  if(scope)sessionStorage.setItem(key,JSON.stringify(scope));
  else sessionStorage.removeItem(key);
  window.dispatchEvent(new Event("achara:library-scope"));
}

export function chunkPage(page:number,text:string){
  const value=text.replace(/\s+/g," ").trim();
  const chunks:LibraryChunk[]=[];

  for(let start=0;start<value.length;start+=1200){
    chunks.push({
      page,text:value.slice(start,start+1400)
    });
  }

  return chunks;
}

const common=new Set([
  "the","and","what","how","why","explain","about",
  "this","that","from","with","please","tell","book",
  "notes","give","meaning","page","question"
]);

function words(text:string){
  return Array.from(new Set(
    (text.toLowerCase().match(/[\p{L}\p{M}\p{N}]+/gu)||([] as string[]))
      .filter(w=>w.length>=2&&!common.has(w))
  ));
}

export async function getLibraryEvidence(
  owner:string,question:string
){
  const scope=getScope(owner);
  if(!scope)return null;

  const book=await readBook(owner,scope.id);
  if(!book)return null;

  const explicit=question.match(/\bpage\s+(\d{1,4})\b/i);
  const page=explicit?Number(explicit[1]):scope.page;

  let query=question;

  if(!page&&/[^\u0000-\u007f]/.test(question)){
    try{
      const {data,error}=await supabase.functions.invoke(
        "copilot-chat",{
          body:{
            language:"en",style:"short",history:[],context:"",
            message:"Return only English search keywords for this textbook question: "+
              question.slice(0,1400)
          }
        }
      );
      if(!error&&typeof data?.reply==="string"){
        query+=" "+data.reply.slice(0,300);
      }
    }catch{/* Local search remains available. */}
  }

  const terms=words(query);

  const excerpts=book.chunks
    .filter(c=>!page||c.page===page)
    .map(c=>{
      const text=c.text.toLowerCase();
      const vocabulary=new Set(words(text));

      const score=terms.reduce((sum,t)=>
        sum+(vocabulary.has(t)?2:text.includes(t)?.3:0),0
      );

      return {chunk:c,score};
    })
    .filter(r=>r.score>0||Boolean(page))
    .sort((a,b)=>b.score-a.score)
    .slice(0,5)
    .map(r=>r.chunk);

  return {
    name:book.name.slice(0,180),
    kind:book.kind,
    requestedPage:page||null,
    excerpts
  };
}
