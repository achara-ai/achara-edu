import { supabase } from '@/integrations/supabase/client';

import { readCopilotSSE } from './readCopilotSSE';

export async function streamCopilot(body:Record<string,unknown>, onDelta:(text:string)=>void, signal?:AbortSignal):Promise<string> {
 const {data:{session}}=await supabase.auth.getSession();
 if(!session)throw new Error('Sign in to use Copilot.');
 const response=await fetch(`${String(import.meta.env.VITE_SUPABASE_URL).replace(/\/$/,'')}/functions/v1/copilot-chat`,{
  method:'POST',headers:{'Authorization':`Bearer ${session.access_token}`,'apikey':import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,'Content-Type':'application/json'},
  body:JSON.stringify({...body,stream:true}),signal
 });
 if(!response.ok){const data=await response.json().catch(()=>null);console.error("Copilot request failed",response.status,data?.error);throw new Error(response.status===401?"Sign in again to use Copilot.":"Copilot is temporarily unavailable. Try again.");}
 if(response.headers.get('content-type')?.includes('text/event-stream')&&response.body)return readCopilotSSE(response.body,onDelta);
 // Older deployed function remains compatible until administrator deploys the patch.
 const data=await response.json();if(typeof data?.reply!=='string'||!data.reply.trim())throw new Error(data?.error||'Copilot returned no reply.');
 onDelta(data.reply);return data.reply.trim();
}
