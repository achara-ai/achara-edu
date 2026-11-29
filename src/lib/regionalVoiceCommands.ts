// Exact regional command aliases: never translate arbitrary student questions into actions.
export type RegionalVoiceCommand = {language: string; phrase: string; command: string; path: string | null; expected: string; feedback: string};
const entries: RegionalVoiceCommand[] = [
  {
    "language": "gu",
    "phrase": "ફોકસ મોડ ખોલો",
    "command": "open focus",
    "path": "/focus/timer",
    "expected": "Opening Focus Mode.",
    "feedback": "ફોકસ મોડ ખોલી રહ્યા છીએ."
  },
  {
    "language": "pa",
    "phrase": "ਫੋਕਸ ਮੋਡ ਖੋਲ੍ਹੋ",
    "command": "open focus",
    "path": "/focus/timer",
    "expected": "Opening Focus Mode.",
    "feedback": "ਫੋਕਸ ਮੋਡ ਖੋਲ੍ਹ ਰਹੇ ਹਾਂ।"
  },
  {
    "language": "or",
    "phrase": "ଫୋକସ୍ ମୋଡ୍ ଖୋଲନ୍ତୁ",
    "command": "open focus",
    "path": "/focus/timer",
    "expected": "Opening Focus Mode.",
    "feedback": "ଫୋକସ୍ ମୋଡ୍ ଖୋଲୁଛି।"
  },
  {
    "language": "gu",
    "phrase": "દિનચર્યા ખોલો",
    "command": "open routines",
    "path": "/routines",
    "expected": "Opening Routines.",
    "feedback": "દિનચર્યા ખોલી રહ્યા છીએ."
  },
  {
    "language": "pa",
    "phrase": "ਰੁਟੀਨ ਖੋਲ੍ਹੋ",
    "command": "open routines",
    "path": "/routines",
    "expected": "Opening Routines.",
    "feedback": "ਰੁਟੀਨ ਖੋਲ੍ਹ ਰਹੇ ਹਾਂ।"
  },
  {
    "language": "or",
    "phrase": "ଦିନଚର୍ଯ୍ୟା ଖୋଲନ୍ତୁ",
    "command": "open routines",
    "path": "/routines",
    "expected": "Opening Routines.",
    "feedback": "ଦିନଚର୍ଯ୍ୟା ଖୋଲୁଛି।"
  },
  {
    "language": "gu",
    "phrase": "અભ્યાસ પાનું ખોલો",
    "command": "open study",
    "path": "/study",
    "expected": "Opening Study.",
    "feedback": "અભ્યાસ પાનું ખોલી રહ્યા છીએ."
  },
  {
    "language": "pa",
    "phrase": "ਪੜ੍ਹਾਈ ਪੰਨਾ ਖੋਲ੍ਹੋ",
    "command": "open study",
    "path": "/study",
    "expected": "Opening Study.",
    "feedback": "ਪੜ੍ਹਾਈ ਪੰਨਾ ਖੋਲ੍ਹ ਰਹੇ ਹਾਂ।"
  },
  {
    "language": "or",
    "phrase": "ପଢ଼ା ପୃଷ୍ଠା ଖୋଲନ୍ତୁ",
    "command": "open study",
    "path": "/study",
    "expected": "Opening Study.",
    "feedback": "ପଢ଼ା ପୃଷ୍ଠା ଖୋଲୁଛି।"
  },
  {
    "language": "gu",
    "phrase": "નોંધો બનાવવાનું પાનું ખોલો",
    "command": "open notes",
    "path": "/study/generate",
    "expected": "Opening Study Generator.",
    "feedback": "નોંધો બનાવવાનું પાનું ખોલી રહ્યા છીએ."
  },
  {
    "language": "pa",
    "phrase": "ਨੋਟਸ ਬਣਾਉਣ ਵਾਲਾ ਪੰਨਾ ਖੋਲ੍ਹੋ",
    "command": "open notes",
    "path": "/study/generate",
    "expected": "Opening Study Generator.",
    "feedback": "ਨੋਟਸ ਬਣਾਉਣ ਵਾਲਾ ਪੰਨਾ ਖੋਲ੍ਹ ਰਹੇ ਹਾਂ।"
  },
  {
    "language": "or",
    "phrase": "ନୋଟ୍ସ ତିଆରି ପୃଷ୍ଠା ଖୋଲନ୍ତୁ",
    "command": "open notes",
    "path": "/study/generate",
    "expected": "Opening Study Generator.",
    "feedback": "ନୋଟ୍ସ ତିଆରି ପୃଷ୍ଠା ଖୋଲୁଛି।"
  },
  {
    "language": "gu",
    "phrase": "સેટિંગ્સ ખોલો",
    "command": "open settings",
    "path": "/settings",
    "expected": "Opening Settings.",
    "feedback": "સેટિંગ્સ ખોલી રહ્યા છીએ."
  },
  {
    "language": "pa",
    "phrase": "ਸੈਟਿੰਗਾਂ ਖੋਲ੍ਹੋ",
    "command": "open settings",
    "path": "/settings",
    "expected": "Opening Settings.",
    "feedback": "ਸੈਟਿੰਗਾਂ ਖੋਲ੍ਹ ਰਹੇ ਹਾਂ।"
  },
  {
    "language": "or",
    "phrase": "ସେଟିଂସ୍ ଖୋଲନ୍ତୁ",
    "command": "open settings",
    "path": "/settings",
    "expected": "Opening Settings.",
    "feedback": "ସେଟିଂସ୍ ଖୋଲୁଛି।"
  },
  {
    "language": "gu",
    "phrase": "કેમેરા સોલ્વર ખોલો",
    "command": "open camera solver",
    "path": "/camera-solver",
    "expected": "Opening Camera Solver.",
    "feedback": "કેમેરા સોલ્વર ખોલી રહ્યા છીએ."
  },
  {
    "language": "pa",
    "phrase": "ਕੈਮਰਾ ਸਾਲਵਰ ਖੋਲ੍ਹੋ",
    "command": "open camera solver",
    "path": "/camera-solver",
    "expected": "Opening Camera Solver.",
    "feedback": "ਕੈਮਰਾ ਸਾਲਵਰ ਖੋਲ੍ਹ ਰਹੇ ਹਾਂ।"
  },
  {
    "language": "or",
    "phrase": "କ୍ୟାମେରା ସଲଭର ଖୋଲନ୍ତୁ",
    "command": "open camera solver",
    "path": "/camera-solver",
    "expected": "Opening Camera Solver.",
    "feedback": "କ୍ୟାମେରା ସଲଭର ଖୋଲୁଛି।"
  },
  {
    "language": "gu",
    "phrase": "ફોકસ ઇતિહાસ ખોલો",
    "command": "open focus history",
    "path": "/focus/history",
    "expected": "Opening Focus History.",
    "feedback": "ફોકસ ઇતિહાસ ખોલી રહ્યા છીએ."
  },
  {
    "language": "pa",
    "phrase": "ਫੋਕਸ ਹਿਸਟਰੀ ਖੋਲ੍ਹੋ",
    "command": "open focus history",
    "path": "/focus/history",
    "expected": "Opening Focus History.",
    "feedback": "ਫੋਕਸ ਹਿਸਟਰੀ ਖੋਲ੍ਹ ਰਹੇ ਹਾਂ।"
  },
  {
    "language": "or",
    "phrase": "ଫୋକସ୍ ଇତିହାସ ଖୋଲନ୍ତୁ",
    "command": "open focus history",
    "path": "/focus/history",
    "expected": "Opening Focus History.",
    "feedback": "ଫୋକସ୍ ଇତିହାସ ଖୋଲୁଛି।"
  },
  {
    "language": "gu",
    "phrase": "મીટિંગ્સ ખોલો",
    "command": "open meetings",
    "path": "/focus/meetings",
    "expected": "Opening Meetings.",
    "feedback": "મીટિંગ્સ ખોલી રહ્યા છીએ."
  },
  {
    "language": "pa",
    "phrase": "ਮੀਟਿੰਗਾਂ ਖੋਲ੍ਹੋ",
    "command": "open meetings",
    "path": "/focus/meetings",
    "expected": "Opening Meetings.",
    "feedback": "ਮੀਟਿੰਗਾਂ ਖੋਲ੍ਹ ਰਹੇ ਹਾਂ।"
  },
  {
    "language": "or",
    "phrase": "ମିଟିଂ ଖୋଲନ୍ତୁ",
    "command": "open meetings",
    "path": "/focus/meetings",
    "expected": "Opening Meetings.",
    "feedback": "ମିଟିଂ ଖୋଲୁଛି।"
  },
  {
    "language": "gu",
    "phrase": "સંગીતનું પાનું ખોલો",
    "command": "open music",
    "path": "/focus/music",
    "expected": "Opening Music.",
    "feedback": "સંગીતનું પાનું ખોલી રહ્યા છીએ."
  },
  {
    "language": "pa",
    "phrase": "ਸੰਗੀਤ ਪੰਨਾ ਖੋਲ੍ਹੋ",
    "command": "open music",
    "path": "/focus/music",
    "expected": "Opening Music.",
    "feedback": "ਸੰਗੀਤ ਪੰਨਾ ਖੋਲ੍ਹ ਰਹੇ ਹਾਂ।"
  },
  {
    "language": "or",
    "phrase": "ସଙ୍ଗୀତ ପୃଷ୍ଠା ଖୋଲନ୍ତୁ",
    "command": "open music",
    "path": "/focus/music",
    "expected": "Opening Music.",
    "feedback": "ସଙ୍ଗୀତ ପୃଷ୍ଠା ଖୋଲୁଛି।"
  },
  {
    "language": "gu",
    "phrase": "પ્રયોગશાળા ખોલો",
    "command": "open lab",
    "path": "/study/simulations",
    "expected": "Opening Virtual Laboratory.",
    "feedback": "પ્રયોગશાળા ખોલી રહ્યા છીએ."
  },
  {
    "language": "pa",
    "phrase": "ਲੈਬ ਖੋਲ੍ਹੋ",
    "command": "open lab",
    "path": "/study/simulations",
    "expected": "Opening Virtual Laboratory.",
    "feedback": "ਲੈਬ ਖੋਲ੍ਹ ਰਹੇ ਹਾਂ।"
  },
  {
    "language": "or",
    "phrase": "ପରୀକ୍ଷାଗାର ଖୋଲନ୍ତୁ",
    "command": "open lab",
    "path": "/study/simulations",
    "expected": "Opening Virtual Laboratory.",
    "feedback": "ପରୀକ୍ଷାଗାର ଖୋଲୁଛି।"
  },
  {
    "language": "gu",
    "phrase": "ફોકસ સેશન શરૂ કરો",
    "command": "start focus",
    "path": null,
    "expected": "A new 25-minute focus session has started.",
    "feedback": "૨૫ મિનિટનું ફોકસ સેશન શરૂ થયું છે."
  },
  {
    "language": "pa",
    "phrase": "ਫੋਕਸ ਸੈਸ਼ਨ ਸ਼ੁਰੂ ਕਰੋ",
    "command": "start focus",
    "path": null,
    "expected": "A new 25-minute focus session has started.",
    "feedback": "25 ਮਿੰਟ ਦਾ ਫੋਕਸ ਸੈਸ਼ਨ ਸ਼ੁਰੂ ਹੋ ਗਿਆ ਹੈ।"
  },
  {
    "language": "or",
    "phrase": "ଫୋକସ୍ ସେସନ୍ ଆରମ୍ଭ କରନ୍ତୁ",
    "command": "start focus",
    "path": null,
    "expected": "A new 25-minute focus session has started.",
    "feedback": "୨୫ ମିନିଟ୍‌ର ଫୋକସ୍ ସେସନ୍ ଆରମ୍ଭ ହୋଇଛି।"
  },
  {
    "language": "gu",
    "phrase": "ફોકસ ટાઈમર થોભાવો",
    "command": "pause focus timer",
    "path": null,
    "expected": "Focus timer paused.",
    "feedback": "ફોકસ ટાઈમર થોભાવ્યો છે."
  },
  {
    "language": "pa",
    "phrase": "ਫੋਕਸ ਟਾਈਮਰ ਰੋਕੋ",
    "command": "pause focus timer",
    "path": null,
    "expected": "Focus timer paused.",
    "feedback": "ਫੋਕਸ ਟਾਈਮਰ ਰੋਕ ਦਿੱਤਾ ਹੈ।"
  },
  {
    "language": "or",
    "phrase": "ଫୋକସ୍ ଟାଇମର ବିରତ କରନ୍ତୁ",
    "command": "pause focus timer",
    "path": null,
    "expected": "Focus timer paused.",
    "feedback": "ଫୋକସ୍ ଟାଇମର ବିରତ ହୋଇଛି।"
  },
  {
    "language": "gu",
    "phrase": "ફોકસ ટાઈમર ફરી શરૂ કરો",
    "command": "resume focus timer",
    "path": null,
    "expected": "Focus timer resumed.",
    "feedback": "ફોકસ ટાઈમર ફરી શરૂ થયો છે."
  },
  {
    "language": "pa",
    "phrase": "ਫੋਕਸ ਟਾਈਮਰ ਮੁੜ ਚਲਾਓ",
    "command": "resume focus timer",
    "path": null,
    "expected": "Focus timer resumed.",
    "feedback": "ਫੋਕਸ ਟਾਈਮਰ ਮੁੜ ਚਾਲੂ ਹੋ ਗਿਆ ਹੈ।"
  },
  {
    "language": "or",
    "phrase": "ଫୋକସ୍ ଟାଇମର ପୁଣି ଚାଲୁ କରନ୍ତୁ",
    "command": "resume focus timer",
    "path": null,
    "expected": "Focus timer resumed.",
    "feedback": "ଫୋକସ୍ ଟାଇମର ପୁଣି ଚାଲୁ ହୋଇଛି।"
  },
  {
    "language": "gu",
    "phrase": "સંગીત વગાડો",
    "command": "play music",
    "path": null,
    "expected": "",
    "feedback": ""
  },
  {
    "language": "pa",
    "phrase": "ਸੰਗੀਤ ਚਲਾਓ",
    "command": "play music",
    "path": null,
    "expected": "",
    "feedback": ""
  },
  {
    "language": "or",
    "phrase": "ସଙ୍ଗୀତ ବଜାନ୍ତୁ",
    "command": "play music",
    "path": null,
    "expected": "",
    "feedback": ""
  },
  {
    "language": "gu",
    "phrase": "સંગીત બંધ કરો",
    "command": "pause music",
    "path": null,
    "expected": "Music paused.",
    "feedback": "સંગીત થોભાવ્યું છે."
  },
  {
    "language": "pa",
    "phrase": "ਸੰਗੀਤ ਰੋਕੋ",
    "command": "pause music",
    "path": null,
    "expected": "Music paused.",
    "feedback": "ਸੰਗੀਤ ਰੋਕ ਦਿੱਤਾ ਹੈ।"
  },
  {
    "language": "or",
    "phrase": "ସଙ୍ଗୀତ ବନ୍ଦ କରନ୍ତୁ",
    "command": "pause music",
    "path": null,
    "expected": "Music paused.",
    "feedback": "ସଙ୍ଗୀତ ବିରତ ହୋଇଛି।"
  },
  {
    "language": "gu",
    "phrase": "સંગીત ફરી વગાડો",
    "command": "resume music",
    "path": null,
    "expected": "Music will resume.",
    "feedback": "સંગીત ફરી શરૂ થશે."
  },
  {
    "language": "pa",
    "phrase": "ਸੰਗੀਤ ਮੁੜ ਚਲਾਓ",
    "command": "resume music",
    "path": null,
    "expected": "Music will resume.",
    "feedback": "ਸੰਗੀਤ ਮੁੜ ਚੱਲੇਗਾ।"
  },
  {
    "language": "or",
    "phrase": "ସଙ୍ଗୀତ ପୁଣି ବଜାନ୍ତୁ",
    "command": "resume music",
    "path": null,
    "expected": "Music will resume.",
    "feedback": "ସଙ୍ଗୀତ ପୁଣି ଚାଲିବ।"
  },
  {
    "language": "gu",
    "phrase": "આગલું ગીત વગાડો",
    "command": "next track",
    "path": null,
    "expected": "",
    "feedback": ""
  },
  {
    "language": "pa",
    "phrase": "ਅਗਲਾ ਗਾਣਾ ਚਲਾਓ",
    "command": "next track",
    "path": null,
    "expected": "",
    "feedback": ""
  },
  {
    "language": "or",
    "phrase": "ପରବର୍ତ୍ତୀ ଗୀତ ବଜାନ୍ତୁ",
    "command": "next track",
    "path": null,
    "expected": "",
    "feedback": ""
  },
  {
    "language": "gu",
    "phrase": "પાછલું ગીત વગાડો",
    "command": "previous track",
    "path": null,
    "expected": "",
    "feedback": ""
  },
  {
    "language": "pa",
    "phrase": "ਪਿਛਲਾ ਗਾਣਾ ਚਲਾਓ",
    "command": "previous track",
    "path": null,
    "expected": "",
    "feedback": ""
  },
  {
    "language": "or",
    "phrase": "ପୂର୍ବ ଗୀତ ବଜାନ୍ତୁ",
    "command": "previous track",
    "path": null,
    "expected": "",
    "feedback": ""
  }
];
const normalize = (value:string) => value.normalize("NFC").trim().replace(/[.!?।॥]+$/u, "").trim().replace(/\s+/gu," ");
export function resolveRegionalCommand(text:string): RegionalVoiceCommand | undefined {
  const normalized=normalize(text);
  return entries.find(entry=>normalize(entry.phrase)===normalized);
}
export function regionalVoiceExamples(language:string){
  return entries.filter(entry=>entry.language===language).map(entry=>({command:entry.phrase,description:entry.command}));
}
// Translate only confirmed outcomes. Preserve original errors and uncertain results.
export function regionalCommandFeedback(entry:RegionalVoiceCommand|undefined, message:string):string {
  return entry?.expected && entry.feedback && message===entry.expected ? entry.feedback : message;
}
