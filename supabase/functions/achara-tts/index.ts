import {
  sarvam,serveVoice,languages,invalid
} from "../_shared/sarvamVoice.ts";

serveVoice(async req=>{
  const data=await req.json();

  const text=String(data.text||"").trim();
  const language=String(data.language||"en");
  const gender=data.gender==="female"?"female":"male";

  if(!text||text.length>2500){
    invalid("Narration requires 1 to 2500 characters.");
  }

  if(!languages.has(language)){
    invalid("Unsupported narration language.");
  }

  const requestedSpeed=Number(data.speed||1);

  const pace=Number.isFinite(requestedSpeed)
    ?Math.max(0.7,Math.min(1.2,requestedSpeed))
    :1;

  const locale=language==="hinglish"?"hi-IN":language==="or"?"od-IN":language+"-IN";

  const result=await sarvam(
    "text-to-speech",
    JSON.stringify({
      text,
      model:"bulbul:v3",
      language_code:locale,
      speaker:gender==="female"?"priya":"shubh",
      pace,
      speech_sample_rate:24000,
      output_audio_codec:"mp3"
    })
  );

  const audioContent=result.audios?.[0];

  if(typeof audioContent!=="string"||!audioContent){
    throw new Error("Empty narration");
  }

  return {
    audioContent,
    mimeType:"audio/mpeg",
    provider:"sarvam"
  };
});
