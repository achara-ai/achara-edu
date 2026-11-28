
import {
  chunkPage,type LibraryBook,type LibraryChunk
} from "./personalLibrary";

export async function importLibraryFile(
  file:File,owner:string,
  progress:(message:string)=>void
):Promise<LibraryBook>{

  if(file.size>150*1024*1024)
    throw new Error("File exceeds 150 MB. Split it into parts.");

  const chunks:LibraryChunk[]=[];
  let pages=1,readablePages=0,total=0;

  if(/\.pdf$/i.test(file.name)){
    const pdf=await import("pdfjs-dist");
    const worker=await import(
      "pdfjs-dist/build/pdf.worker.min.mjs?url"
    );

    pdf.GlobalWorkerOptions.workerSrc=worker.default;

    const task=pdf.getDocument({
      data:new Uint8Array(await file.arrayBuffer()),
    });

    try{
      const document=await task.promise;
      pages=document.numPages;

      if(pages>1500)
        throw new Error("Split PDFs longer than 1500 pages.");

      for(let i=1;i<=pages;i++){
        progress(`Reading page ${i} of ${pages}`);
        const page=await document.getPage(i);
        const content=await page.getTextContent();

        const text=content.items.map(item=>
          "str" in item?item.str:""
        ).join(" ").trim();

        total+=text.length;

        if(total>4_000_000)
          throw new Error("Textbook is too large. Split it into parts.");

        if(text){
          readablePages++;
          chunks.push(...chunkPage(i,text));
        }

        page.cleanup();

        if(i%5===0)
          await new Promise(resolve=>setTimeout(resolve,0));
      }
    }finally{
      await task.destroy();
    }
  }else if(/\.(txt|md)$/i.test(file.name)){
    const text=await file.text();

    if(text.length>4_000_000)
      throw new Error("Text file exceeds the text limit.");

    chunks.push(...chunkPage(1,text));
    readablePages=text.trim()?1:0;
  }else{
    throw new Error("Choose PDF, TXT or Markdown.");
  }

  if(!chunks.length)
    throw new Error("No readable text found. Scanned PDFs require OCR.");

  return {
    id:owner+":"+crypto.randomUUID(),
    owner,name:file.name,
    kind:/\.pdf$/i.test(file.name)?"pdf":"notes",
    pages,readablePages,created:Date.now(),chunks
  };
}
