// Speech-only spelling normalization. Do not modify chat transcripts.
const phrases: Record<string,string> = {
  'aap ke':'आपके','aap ki':'आपकी','aap ka':'आपका','is liye':'इसलिए',
  'ke liye':'के लिए','ke baare mein':'के बारे में','ki tarah':'की तरह',
  'kar sakte hain':'कर सकते हैं','kar sakta hai':'कर सकता है','ho sakta hai':'हो सकता है',
  'ho jata hai':'हो जाता है','hota hai':'होता है','hoti hai':'होती है',
  'kya hai':'क्या है','kaise hota hai':'कैसे होता है','samajh lo':'समझ लो',
  'dhyaan se':'ध्यान से','main hoon':'मैं हूँ','main aapko':'मैं आपको',
  'mein':'में','main':'मैं','aap':'आप','aapko':'आपको','aapka':'आपका','aapki':'आपकी','aapke':'आपके',
  'tum':'तुम','tumhe':'तुम्हें','hum':'हम','ham':'हम','humein':'हमें','mujhe':'मुझे',
  'yeh':'यह','ye':'ये','yah':'यह','woh':'वह','voh':'वह','vo':'वो','uska':'उसका','iska':'इसका','iske':'इसके','iski':'इसकी','uske':'उसके',
  'hai':'है','hain':'हैं','hoon':'हूँ','hun':'हूँ','tha':'था','thi':'थी','the':'the',
  'hoga':'होगा','hogi':'होगी','hote':'होते','hota':'होता','hoti':'होती','ho':'हो',
  'kya':'क्या','kyun':'क्यों','kyon':'क्यों','kaise':'कैसे','kab':'कब','kahan':'कहाँ','kitna':'कितना','kitne':'कितने','kitni':'कितनी',
  'ka':'का','ki':'की','ke':'के','ko':'को','se':'से','par':'पर','aur':'और','ya':'या','lekin':'लेकिन','agar':'अगर','toh':'तो','phir':'फिर',
  'nahi':'नहीं','nahin':'नहीं','haan':'हाँ','han':'हाँ','ab':'अब','aaj':'आज','kal':'कल','jab':'जब','tab':'तब','tak':'तक',
  'karne':'करने','karna':'करना','karo':'करो','karta':'करता','karte':'करते','karti':'करती','kiya':'किया','kijiye':'कीजिए','karenge':'करेंगे','karein':'करें',
  'samajh':'समझ','samjho':'समझो','samjhana':'समझाना','samjhte':'समझते','samjhiye':'समझिए','dekho':'देखो','dikhao':'दिखाओ','dekhiye':'देखिए',
  'chalo':'चलो','chaliye':'चलिए','padhna':'पढ़ना','padho':'पढ़ो','padhte':'पढ़ते','padhai':'पढ़ाई','seekho':'सीखो','sikho':'सीखो','seekhna':'सीखना',
  'bahut':'बहुत','zyada':'ज़्यादा','jyada':'ज़्यादा','kam':'कम','achha':'अच्छा','accha':'अच्छा','sahi':'सही','galat':'गलत','bilkul':'बिल्कुल',
  'dono':'दोनों','sabhi':'सभी','ek':'एक','do':'do','teen':'तीन','paanch':'पाँच','pehla':'पहला','dusra':'दूसरा',
  'madad':'मदद','zaroori':'ज़रूरी','jaruri':'ज़रूरी','matlab':'मतलब','udaharan':'उदाहरण','dhyaan':'ध्यान','dhyan':'ध्यान',
  'banta':'बनता','banti':'बनती','bante':'बनते','banao':'बनाओ','milkar':'मिलकर','milta':'मिलता','milte':'मिलते',
  'andar':'अंदर','bahar':'बाहर','upar':'ऊपर','neeche':'नीचे','beech':'बीच','liye':'लिए','wala':'वाला','wali':'वाली','wale':'वाले',
  'namaste':'नमस्ते','shukriya':'शुक्रिया','dhanyavaad':'धन्यवाद','chahiye':'चाहिए','sakte':'सकते','sakta':'सकता','sakti':'सकती'
};
const keys=Object.keys(phrases).filter(k=>phrases[k]!==k).sort((a,b)=>b.length-a.length);
const pattern=new RegExp('\\b(?:'+keys.map(k=>k.replace(/ /g,'\\s+')).join('|')+')\\b','gi');
// Only map known Hindi terms when there is evidence of a Hindi clause. Avoid
// interpreting an ordinary English sentence as Hindi just because of “main”.
export function prepareHinglishSpeech(text:string):string {
  return text.split(/(?<=[.!?।\n])\s*/).map(clause=>{
    const hindi=/[\u0900-\u097f]|\b(?:hai|hain|hoon|aap|aapko|kya|kaise|kyun|nahi|mein|karo|chahiye|aur|toh|namaste|samjho|chaliye|hota|hoti)\b/i.test(clause);
    if(!hindi)return clause;
    return clause.replace(pattern,word=>{
      // Preserve capitalized technical abbreviations and English uppercase text.
      if(word.length>1&&word===word.toUpperCase())return word;
      if(/^main$/i.test(word)&&/\bmain\s+(?:reason|point|idea|function|role|topic|difference|component|purpose|part|memory|source|branch)\b/i.test(clause))return word;
      return phrases[word.toLowerCase().replace(/\s+/g,' ')]||word;
    }).replace(/\b(?:DNA|RNA|ATP|CPU|GPU|RAM|NEET|KCET|JEE)\b/g,abbr=>({DNA:'डी एन ए',RNA:'आर एन ए',ATP:'ए टी पी',CPU:'सी पी यू',GPU:'जी पी यू',RAM:'रैम',NEET:'नीट',KCET:'के सी ई टी',JEE:'जे ई ई'}[abbr]||abbr));
  }).join(' ');
}
