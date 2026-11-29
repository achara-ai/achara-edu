// User-selected ĀCHĀRA learning languages. Hinglish is Hindi + English written in Latin script.
export const INDIAN_LANGUAGES = [
  {code:'en',name:'English',native:'English',locale:'en-IN',greeting:'Hello! I am ready to help you study.'},
  {code:'hi',name:'Hindi',native:'हिन्दी',locale:'hi-IN',greeting:'नमस्ते! मैं आपकी पढ़ाई में मदद कर सकता हूँ।'},
  {code:'kn',name:'Kannada',native:'ಕನ್ನಡ',locale:'kn-IN',greeting:'ನಮಸ್ಕಾರ! ನಾನು ನಿಮಗೆ ಸಹಾಯ ಮಾಡಲು ಸಿದ್ಧ.'},
  {code:'ta',name:'Tamil',native:'தமிழ்',locale:'ta-IN',greeting:'வணக்கம்! உங்களுக்கு உதவ நான் தயாராக இருக்கிறேன்.'},
  {code:'te',name:'Telugu',native:'తెలుగు',locale:'te-IN',greeting:'నమస్కారం! మీ చదువులో సహాయం చేయడానికి సిద్ధంగా ఉన్నాను.'},
  {code:'ml',name:'Malayalam',native:'മലയാളം',locale:'ml-IN',greeting:'നമസ്കാരം! പഠനത്തിൽ നിങ്ങളെ സഹായിക്കാൻ ഞാൻ തയ്യാറാണ്.'},
  {code:'mr',name:'Marathi',native:'मराठी',locale:'mr-IN',greeting:'नमस्कार! अभ्यासासाठी मी तयार आहे.'},
  {code:'bn',name:'Bengali',native:'বাংলা',locale:'bn-IN',greeting:'নমস্কার! আমি পড়াশোনায় সাহায্য করতে প্রস্তুত।'},
  {code:'gu',name:'Gujarati',native:'ગુજરાતી',locale:'gu-IN',greeting:'નમસ્તે! હું તમને અભ્યાસમાં મદદ કરવા તૈયાર છું.'},
  {code:'pa',name:'Punjabi',native:'ਪੰਜਾਬੀ',locale:'pa-IN',greeting:'ਸਤ ਸ੍ਰੀ ਅਕਾਲ! ਮੈਂ ਤੁਹਾਡੀ ਪੜ੍ਹਾਈ ਵਿੱਚ ਮਦਦ ਕਰਨ ਲਈ ਤਿਆਰ ਹਾਂ।'},
  {code:'or',name:'Odia',native:'ଓଡ଼ିଆ',locale:'or-IN',greeting:'ନମସ୍କାର! ମୁଁ ଆପଣଙ୍କ ପଢ଼ାରେ ସାହାଯ୍ୟ କରିବାକୁ ପ୍ରସ୍ତୁତ।'},
  {code:'hinglish',name:'Hinglish',native:'Hinglish (Hindi + English)',locale:'hi-IN',greeting:'Namaste! Main aapki study mein help karne ke liye ready hoon.'},
] as const;
export const getLanguageLocale = (code:string):string => INDIAN_LANGUAGES.find(x=>x.code===code)?.locale ?? 'en-IN';
export const getLanguageName = (code:string):string => INDIAN_LANGUAGES.find(x=>x.code===code)?.name ?? 'English';
