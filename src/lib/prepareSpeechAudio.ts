let first=true;
export async function prepareSpeechAudio(blob:Blob):Promise<Blob>{
 if(!first)return blob;
 try{const ctx=new OfflineAudioContext(1,1,24000);const decoded=await ctx.decodeAudioData(await blob.arrayBuffer());const rate=decoded.sampleRate,pad=Math.round(rate*2),n=pad+decoded.length,channels=decoded.numberOfChannels;const b=new ArrayBuffer(44+n*channels*2),v=new DataView(b);const str=(p:number,s:string)=>{for(let i=0;i<s.length;i++)v.setUint8(p+i,s.charCodeAt(i))};str(0,'RIFF');v.setUint32(4,b.byteLength-8,true);str(8,'WAVE');str(12,'fmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,channels,true);v.setUint32(24,rate,true);v.setUint32(28,rate*channels*2,true);v.setUint16(32,channels*2,true);v.setUint16(34,16,true);str(36,'data');v.setUint32(40,b.byteLength-44,true);for(let c=0;c<channels;c++){const a=decoded.getChannelData(c);for(let i=0;i<a.length;i++)v.setInt16(44+((i+pad)*channels+c)*2,Math.round(Math.max(-1,Math.min(1,a[i]))*32767),true)}return new Blob([b],{type:'audio/wav'});}catch{return blob;}
}
export function markSpeechPlayed(){first=false;}
