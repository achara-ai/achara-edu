export type MusicIntent = {kind:"play";ids:string[]} | {kind:"next"|"previous"|"pause"|"resume"|"status"} | {kind:"volume";percent:number};
const aliases:Record<string,string[]>={
 "limitless-focus":["limitless focus super concentration","limitless super concentration","super concentration"],
 "limitless-waves":["limitless focus work and study","limitless work and study","limitless study waves","work and study"],
 "intense-study":["intense study focus","intense study"],
 "quantum-focus":["quantum focus","quantum"],
 "pure-focus":["pure 40 hz focus","pure 40 hz binaural beats","pure 40 hz","pure focus"],
 "deep-focus":["ultra deep concentration","deep concentration","deep focus"],
 "exam-focus":["exam study music","exam study focus","exam study","exam focus"],
 "brainwave-focus":["gamma brainwave study","40 hz study music","brainwave focus","gamma brainwave","brainwave study"]
};
const norm=(s:string)=>s.toLowerCase().replace(/&/g," and ").replace(/40\s*hz/g,"40 hz").replace(/[^\p{L}\p{N}\p{M}]+/gu," ").trim().replace(/\s+/g," ");
export function parseMusicCommand(text:string,hasTrack=false):MusicIntent|null{
 const q=norm(text);const contains=(s:string)=>` ${q} `.includes(` ${s} `);
 // Keep questions and timer requests out of the playback command route.
 if(/^(?:what (?:is|are)|why|explain|teach|how (?:does|do|can|is|to))\b/.test(q)&&!/^what (?:is playing|music is playing)/.test(q))return null;
 if(/\b(?:timer|pomodoro|study session|focus session)\b/.test(q))return null;
 const matches=Object.entries(aliases).flatMap(([id,terms])=>terms.filter(contains).map(term=>({id,length:term.length}))).sort((a,b)=>b.length-a.length);
 let ids=matches.length?[...new Set(matches.filter(x=>x.length===matches[0].length).map(x=>x.id))]:[];
 if(!ids.length&&contains("limitless focus"))ids=["limitless-focus","limitless-waves"];
 const scope=ids.length>0||/\b(?:music|song|track|playlist|binaural beats)\b|गाना|म्यूज़िक|संगीत/.test(q);
 const bare=hasTrack&&/^(?:please )?(?:next|previous|back|pause|resume|stop|continue|skip)(?: please)?$/.test(q);
 if((scope||bare)&&/\b(?:next|skip|agla|agli)\b|अगला/.test(q))return {kind:"next"};
 if((scope||bare)&&/\b(?:previous|prev|back|pichla|pichhla)\b|पिछला/.test(q))return {kind:"previous"};
 if((scope||bare)&&/\b(?:pause|stop|band|bandh|roko|ruko)\b|बंद|रोको/.test(q))return {kind:"pause"};
 if((scope||bare)&&/\b(?:resume|continue|chalu)\b|चालू/.test(q))return {kind:"resume"};
 if(/\b(?:now playing|what is playing|which (?:music|song|track) is playing|what music is playing)\b/.test(q))return {kind:"status"};
 const v=q.match(/\b(?:music )?volume\s+(?:to\s+)?(\d{1,3})\b/);
 if(v)return {kind:"volume",percent:Math.min(100,Number(v[1]))};
 const start=/\b(?:play|start|put on|switch to|change to|bajao|chalao|lagao|chala do|laga do)\b|बजाओ|चलाओ|लगाओ/.test(q);
 if(start&&(scope||ids.length)){
   const generic=/^(?:please )?(?:(?:play|start|put on|switch to|change to) (?:some |the |my )?(?:(?:study|focus|calming|background) )?(?:music|songs?|tracks?|playlist|binaural beats)(?: please)?|(?:music|song|gaana|गाना|संगीत) (?:chalao|bajao|lagao|chala do|laga do|चलाओ|बजाओ))$/.test(q);
   return {kind:"play",ids:ids.length||generic?ids:["unknown"]};
 }
 return null;
}
