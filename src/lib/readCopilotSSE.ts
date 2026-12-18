// Accept SSE from Gemini; ignore thought parts and fail visibly on incomplete responses.
export async function readCopilotSSE(body:ReadableStream<Uint8Array>, onDelta:(text:string)=>void):Promise<string> {
 const reader=body.getReader(); const decoder=new TextDecoder();
 let buffer='', answer='', finish='';
 const consume=(event:string)=>{
  const payload=event.split(/\r?\n/).filter(x=>x.startsWith('data:')).map(x=>x.slice(5).trimStart()).join('\n');
  if(!payload||payload==='[DONE]')return;
  const data=JSON.parse(payload);
  if(data.error)throw new Error('Copilot provider interrupted the answer.');
  const candidate=data.candidates?.[0];
  if(candidate?.finishReason)finish=candidate.finishReason;
  const delta=(candidate?.content?.parts||[]).filter((p:{thought?:boolean})=>!p.thought).map((p:{text?:string})=>p.text||'').join('');
  if(delta){answer+=delta;onDelta(delta);}
 };
 const drain=()=>{let m:RegExpExecArray|null;while((m=/\r?\n\r?\n/.exec(buffer))!==null){const event=buffer.slice(0,m.index);buffer=buffer.slice(m.index+m[0].length);consume(event);}};
 try {
  while(true){const {done,value}=await reader.read();if(done)break;buffer+=decoder.decode(value,{stream:true});drain();}
  buffer+=decoder.decode();drain();if(buffer.trim())consume(buffer);
  if(!answer.trim())throw new Error('Copilot returned no usable answer. Please try again.');
  if(finish!=='STOP')throw new Error(finish==='MAX_TOKENS'?'Copilot reached its answer limit. Please request a shorter explanation.':'Copilot response was interrupted. Please try again.');
  return answer.trim();
 } finally {await reader.cancel().catch(()=>{});reader.releaseLock();}
}
