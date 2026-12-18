export const SESSION='2026–27';
export function academicSources(board:string,grade:number){
 const b=board.toLowerCase();
 if(b.includes('cbse'))return [{title:grade<=8?'NCERT current textbooks':'CBSE curriculum 2026–27',url:grade<=8?'https://ncert.nic.in/textbook.php':'https://cbseacademic.nic.in/curriculum_2027.html'},...(grade===10?[{title:'Class X model papers and marking schemes 2026–27',url:'https://cbseacademic.nic.in/sqp_classx_2026-27.html'},{title:'Official previous examination papers',url:'https://www.cbse.gov.in/cbsenew/question-paper.html'},{title:'Official marking schemes',url:'https://www.cbse.gov.in/cbsenew/marking-scheme.html'}]:[])];
 if(/icse|isc|cisce/.test(b))return [{title:'CISCE official curriculum and examination resources',url:'https://cisce.org/'}];
 if(/karnataka/.test(b))return [{title:'Karnataka examination board',url:'https://kseab.karnataka.gov.in/'}];
 return [];
}

const cbseBase='https://cbseacademic.nic.in/web_material/CurriculumMain27/';
export function subjectSyllabus(board:string,grade:number,subject:string){
 if(!board.toLowerCase().includes('cbse'))return null;
 const subjectKey=subject.trim().toLowerCase(),math=subjectKey==='mathematics'||subjectKey==='maths';
 let file='';
 if(grade===9)file=math?'SecPart1/Maths_SecP1IX_2026-27.pdf':subjectKey==='science'?'SecPart1/ScienceSt_SecP1_2026-27.pdf':'';
 if(grade===10)file=math?'SecPart1/Maths_SecP1X_2026-27.pdf':subjectKey==='science'?'SecPart1/Science_SecP1_2026-27.pdf':'';
 if(grade===11||grade===12)file=math?'SecPart2/Maths_SecP2_2026-27.pdf':({physics:'SecPart2/Physics_SecP2_2026-27.pdf',chemistry:'SecPart2/Chemistry_SecP2_2026-27.pdf','computer science':'SecPart2/Computer_Science_SecP2_2026-27.pdf'} as Record<string,string>)[subjectKey]||'';
 return file?cbseBase+file:null;
}
export async function academicPdfText(file:File,range?:[number,number]){
 if(file.size>20*1024*1024)throw Error('Choose a PDF under 20 MB.');
 const pdf=await import('pdfjs-dist'),worker=await import('pdfjs-dist/build/pdf.worker.min.mjs?url');pdf.GlobalWorkerOptions.workerSrc=worker.default;
 const task=pdf.getDocument({data:new Uint8Array(await file.arrayBuffer())});
 try{const doc=await task.promise;if(doc.numPages>60)throw Error('Choose a shorter PDF (up to 60 pages).');const parts:string[]=[];for(let i=range?.[0]||1;i<=Math.min(doc.numPages,range?.[1]||doc.numPages);i++){const page=await doc.getPage(i),content=await page.getTextContent();parts.push(content.items.map(item=>'str' in item?item.str:'').join(' '));}const text=parts.join('\n\n').trim();if(text.length<30)throw Error('This PDF has no readable text. Paste the relevant syllabus or questions instead.');return text;}finally{await task.destroy()}
}

export function syllabusPages(url:string,grade:number):[number,number]|undefined{if(grade!==11&&grade!==12)return undefined;const ranges:Record<string,[[number,number],[number,number]]>={Physics:[[1,11],[12,23]],Chemistry:[[1,7],[8,15]],Maths:[[1,6],[7,12]],Computer_Science:[[1,4],[5,8]]};const key=Object.keys(ranges).find(k=>url.includes('/'+k+'_'));return key?ranges[key][grade===11?0:1]:undefined;}
