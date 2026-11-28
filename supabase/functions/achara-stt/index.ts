import {
  sarvam,serveVoice,languages,invalid
} from "../_shared/sarvamVoice.ts";

serveVoice(async req=>{
  const form=await req.formData();
  const audio=form.get("file");
  const language=String(form.get("language")||"en");

  if(!(audio instanceof File)||
     !audio.type.startsWith("audio/")||
     audio.size<200||audio.size>5000000){
    invalid("A short audio recording is required.");
  }

  if(!languages.has(language)){
    invalid("Unsupported language.");
  }

  const body=new FormData();

  body.append("file",audio,audio.name);
  body.append("model","saaras:v4");
  body.append("language_code","unknown");

  body.append(
    "mode",
    language==="hinglish"?"codemix":"transcribe"
  );

  const result=await sarvam("speech-to-text",body);

  const text=String(result.transcript||"").trim();

  return {
    text,
    language_code:result.language_code||null,
    provider:"sarvam"
  };
});
