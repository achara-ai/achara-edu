import { createClient } from "npm:@supabase/supabase-js@2";

const origins = new Set([
  "http://localhost:8080",
  "http://127.0.0.1:8080",
  "http://localhost:8081",
  "http://127.0.0.1:8081",
  "http://localhost:8082",
  "http://127.0.0.1:8082",
  "https://achara-edu.netlify.app",
  ...(Deno.env.get("APP_ORIGIN") || "")
    .split(",").map(x=>x.trim()).filter(Boolean)
]);

class VoiceError extends Error {
  constructor(message:string, public status=503){
    super(message);
  }
}

export const languages = new Set([
  "en","hi","kn","ta","te","ml","mr","bn","gu","pa","or","hinglish"
]);

export async function sarvam(
  endpoint:"speech-to-text"|"text-to-speech",
  body:FormData|string
){
  const keys=[...new Set([
    Deno.env.get("SARVAM_API_KEY"),
    Deno.env.get("SARVAM_API_KEY_2"),
    Deno.env.get("SARVAM_API_KEY_3")
  ].map(k=>k?.trim()).filter(Boolean))] as string[];

  if(!keys.length){
    throw new VoiceError("Voice service is not configured.");
  }

  for(const key of keys){
    const headers:Record<string,string>={
      "api-subscription-key":key
    };

    if(typeof body==="string"){
      headers["Content-Type"]="application/json";
    }

    const response=await fetch(
      "https://api.sarvam.ai/"+endpoint,
      {
        method:"POST",
        headers,
        body,
        signal:AbortSignal.timeout(45000)
      }
    );

    const result=await response.json().catch(()=>null);

    if(response.ok && result)return result;

    const code=result?.error?.code;

    // Never rotate credentials to circumvent quota or rate limits.
    if(response.status===402 || code==="insufficient_quota_error"){
      throw new VoiceError(
        "Cloud voice credits are exhausted. Please use text input.",
        402
      );
    }

    if(response.status===429){
      throw new VoiceError(
        "Voice service is busy. Please try again later.",
        429
      );
    }

    // Authorized backup credentials for invalid-key failures only.
    if((response.status===403 || response.status===401) &&
       code==="invalid_api_key_error"){
      continue;
    }

    throw new VoiceError(
      "Voice service could not complete this request. Please try text.",
      503
    );
  }

  throw new VoiceError(
    "Voice credentials require administrator attention."
  );
}

export function serveVoice(
  handler:(req:Request)=>Promise<unknown>
){
  Deno.serve(async req=>{
    const origin=req.headers.get("Origin")||"";

    const headers={
      "Access-Control-Allow-Origin":
        origins.has(origin)?origin:"https://achara-edu.netlify.app",
      "Access-Control-Allow-Headers":
        "authorization, apikey, content-type, x-client-info, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
      "Access-Control-Allow-Methods":"POST,OPTIONS",
      "Content-Type":"application/json",
      "Vary":"Origin"
    };

    const reply=(data:unknown,status=200)=>
      new Response(JSON.stringify(data),{status,headers});

    if(origin&&!origins.has(origin)){
      return reply({error:"Origin not allowed"},403);
    }

    if(req.method==="OPTIONS"){
      return new Response(null,{status:204,headers});
    }

    if(req.method!=="POST"){
      return reply({error:"Method not allowed"},405);
    }

    try{
      const authorization=req.headers.get("Authorization")||"";

      if(!authorization.startsWith("Bearer ")){
        return reply({error:"Sign in required"},401);
      }

      const sb=createClient(
        Deno.env.get("SUPABASE_URL")!,
        Deno.env.get("SUPABASE_ANON_KEY")!,
        {global:{headers:{Authorization:authorization}}}
      );

      const {data:{user},error}=await sb.auth.getUser();

      if(error||!user){
        return reply({error:"Unauthorized"},401);
      }

      return reply(await handler(req));

    }catch(err){
      if(err instanceof VoiceError){
        return reply({error:err.message},err.status);
      }

      return reply({
        error:"Voice temporarily unavailable. Please use text input."
      },503);
    }
  });
}

export function invalid(message:string):never{
  throw new VoiceError(message,400);
}
