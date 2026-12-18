import {normalizeMath} from "./normalizeMath";
import { verbalizeMath } from "./mathSpeech";
import {prepareHinglishSpeech} from "./hinglishSpeech";

const supported = [
  "en","hi","kn","ta","te","ml","mr","bn","gu","pa","or","hinglish"
];

export function resolveSpeechLanguage(locale=""):string {
  const selected=localStorage.getItem("achara-language")||"en";
  const requested=locale.toLowerCase().split("-")[0];

  if(requested==="hi"&&selected==="hinglish")
    return "hinglish";

  if(supported.includes(requested))
    return requested;

  return supported.includes(selected)?selected:"en";
}

const brand:Record<string,string>={
  en:"Aah chaa raa",
  hi:"आचारा",
  hinglish:"आचारा",
  kn:"ಆಚಾರಾ",
  ta:"ஆச்சாரா",
  te:"ఆచారా",
  ml:"ആചാരാ",
  mr:"आचारा",
  bn:"আচারা",
  gu:"આચારા",
  pa:"ਆਚਾਰਾ",
  or:"ଆଚାରା"
};

const degree:Record<string,string>={
  en:"degrees",
  hi:"डिग्री",
  hinglish:"डिग्री",
  kn:"ಡಿಗ್ರಿ",
  ta:"டிகிரி",
  te:"డిగ్రీ",
  ml:"ഡിഗ്രി",
  mr:"अंश",
  bn:"ডিগ্রি",
  gu:"ડિગ્રી",
  pa:"ਡਿਗਰੀ",
  or:"ଡିଗ୍ରୀ"
};

export function normalizeSpeechText(
  input:string,locale="en"
):string {

  const lang=locale.toLowerCase().split("-")[0];
  const name=brand[lang]||brand.en;
  const unit=degree[lang]||degree.en;

  let text=verbalizeMath(normalizeMath(input)).normalize("NFKC");

  // Preserve the final vowel in the brand name.
  text=text.replace(
    /[ĀāAa]{1,2}ch[ĀāAa]{1,2}r[ĀāAa]{1,2}/giu,
    name
  );

  text=text.replace(
    /\bA\s+C\s+H\s+A\s+R\s+A\b/gi,
    name
  );

  text=text.replace(
    /\bD\s+E\s+(?:E\s+)?G\s+R\s+E\s+E\b/gi,
    "degree"
  );

  text=text.replace(
    /\bDEEGREES?\b/gi,
    m=>m.toLowerCase().endsWith("s")?"degrees":"degree"
  );

  if(lang==="en"){
    text=text.replace(
      /(\d+(?:\.\d+)?)\s*°\s*C\b/g,
      "$1 degrees Celsius"
    );

    text=text.replace(
      /(\d+(?:\.\d+)?)\s*°\s*F\b/g,
      "$1 degrees Fahrenheit"
    );

    text=text.replace(
      /(\d+(?:\.\d+)?)\s*°/g,
      "$1 degrees"
    );

    text=text.replace(
      /\bDEGREES?\b/gi,m=>m.toLowerCase()
    );

    // Speak the reported angle as a natural phrase.
    text=text.replace(
      /\b90\s+degrees?\b/gi,
      "ninety degrees"
    );

    text=text.replace(
      /(\d+(?:\.\d+)?)\s*km\b/gi,
      "$1 kilometres"
    );

    text=text.replace(
      /(\d+(?:\.\d+)?)\s*kg\b/gi,
      "$1 kilograms"
    );

    text=text.replace(
      /(\d+(?:\.\d+)?)\s*%/g,
      "$1 percent"
    );

  }else{
    text=text.replace(
      /(\d+(?:\.\d+)?)\s*°\s*([CF])\b/g,
      (_,number,scale)=>`${number} ${unit} ${
        scale==="C"?"Celsius":"Fahrenheit"
      }`
    );

    text=text.replace(
      /(\d+(?:\.\d+)?)\s*°/g,
      `$1 ${unit}`
    );

    text=text.replace(/\bdegrees?\b/gi,unit);
  }

  text=text.replace(/```[\s\S]*?```/g," ");
  text=text.replace(/\[([^\]]+)\]\([^)]+\)/g,"$1");
  text=text.replace(/\*\*([^*]+)\*\*/g,"$1");
  text=text.replace(/^\s*#{1,6}\s*/gm,"");
  text=text.replace(/`([^`]+)`/g,"$1");
  text=text.replace(/^\s*[-*+]\s+/gm, "").replace(/\*{1,2}([^*]+)\*{1,2}/g,"$1");

  if(lang==="hinglish")text=prepareHinglishSpeech(text);
  return text.replace(/[ \t]+/g," ").trim();
}
