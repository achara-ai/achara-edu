
import {functionError} from "@/lib/speechPreferences";
import {supabase} from "@/integrations/supabase/client";

export type RecordingState =
  "idle" | "starting" | "recording" | "paused" | "processing";

let recordingState:RecordingState="idle";
let recordingInUse=false;

let activeControls:{
  pause:()=>void;
  resume:()=>void;
  stop:()=>void;
  cancel:()=>void;
}|null=null;

function publish(state:RecordingState){
  recordingState=state;

  window.dispatchEvent(new CustomEvent(
    "achara:recording-state",{detail:state}
  ));

  window.dispatchEvent(new CustomEvent(
    "achara:mic-state",{
      detail:state==="processing"?"thinking":
        state==="recording"?"listening":"idle"
    }
  ));
}

export const getRecordingState=()=>recordingState;
export const pauseRecording=()=>activeControls?.pause();
export const resumeRecording=()=>activeControls?.resume();
export const finishRecording=()=>activeControls?.stop();
export const cancelVoiceRecording=()=>activeControls?.cancel();

async function toWav(blob:Blob):Promise<Blob>{
  const decoder=new OfflineAudioContext(1,1,16000);
  const decoded=await decoder.decodeAudioData(
    await blob.arrayBuffer()
  );

  const offline=new OfflineAudioContext(
    1,Math.max(1,Math.ceil(decoded.duration*16000)),16000
  );

  const source=offline.createBufferSource();
  source.buffer=decoded;
  source.connect(offline.destination);
  source.start();

  const rendered=await offline.startRendering();
  const pcm=rendered.getChannelData(0);

  const buffer=new ArrayBuffer(44+pcm.length*2);
  const view=new DataView(buffer);

  const tag=(offset:number,text:string)=>{
    for(let i=0;i<text.length;i++){
      view.setUint8(offset+i,text.charCodeAt(i));
    }
  };

  tag(0,"RIFF");
  view.setUint32(4,36+pcm.length*2,true);
  tag(8,"WAVE");
  tag(12,"fmt ");
  view.setUint32(16,16,true);
  view.setUint16(20,1,true);
  view.setUint16(22,1,true);
  view.setUint32(24,16000,true);
  view.setUint32(28,32000,true);
  view.setUint16(32,2,true);
  view.setUint16(34,16,true);
  tag(36,"data");
  view.setUint32(40,pcm.length*2,true);

  for(let i=0;i<pcm.length;i++){
    const sample=Math.max(-1,Math.min(1,pcm[i]));
    view.setInt16(
      44+i*2,
      sample<0?sample*32768:sample*32767,
      true
    );
  }

  return new Blob([buffer],{type:"audio/wav"});
}

export async function beginVoiceRecording(
  onText:(text:string)=>void,
  onError:(message:string)=>void,
  onFinish:()=>void,
  onProcessing?:()=>void,
  onReady?:()=>void
):Promise<()=>void>{

  if(recordingInUse){
    throw new Error("A microphone session is already active");
  }

  if(!navigator.mediaDevices?.getUserMedia||
    typeof MediaRecorder==="undefined"){
    throw new Error("Microphone unavailable in this browser");
  }

  recordingInUse=true;
  publish("starting");

  let stream:MediaStream;

  try{
    let expired=false;
    let permissionTimer:ReturnType<typeof setTimeout>|undefined;
    const request=navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true,channelCount:{ideal:1}}});
    const guarded=request.then(media=>{if(expired){media.getTracks().forEach(t=>t.stop());throw new Error("Microphone permission request expired");}return media;});
    try{stream=await Promise.race([guarded,new Promise<MediaStream>((_,reject)=>{permissionTimer=setTimeout(()=>{expired=true;reject(new Error("Microphone access timed out. Check your browser permission and retry."));},20000);})]);}finally{clearTimeout(permissionTimer);}
  }catch(e){
    recordingInUse=false;
    publish("idle");
    throw e;
  }

  const chunks:Blob[]=[];
  let recorder:MediaRecorder;

  try{
    recorder=new MediaRecorder(
      stream,
      MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
        ?{mimeType:"audio/webm;codecs=opus"}
        :undefined
    );
  }catch(e){
    stream.getTracks().forEach(t=>t.stop());
    recordingInUse=false;
    publish("idle");
    throw e;
  }

  let stopped=false;
  let finished=false;
  let cancelled=false;
  let heardSpeech=false;
  let failed=false;
  let lastSpeech=performance.now();
  let silenceStart=performance.now();
  let vad:ReturnType<typeof setInterval>|undefined;
  let deadline:ReturnType<typeof setTimeout>|undefined;
  let context:AudioContext|undefined;
  let startWatch:ReturnType<typeof setTimeout>|undefined;
  let stopWatch:ReturnType<typeof setTimeout>|undefined;
  let processingWatch:ReturnType<typeof setTimeout>|undefined;

  function release(){
    clearInterval(vad);
    clearTimeout(deadline);
    clearTimeout(startWatch);
    clearTimeout(stopWatch);

    stream.getTracks().forEach(t=>t.stop());

    if(context&&context.state!=="closed"){
      void context.close().catch(()=>{});
    }
  }

  function finish(){
    if(finished)return;
    finished=true;
    clearTimeout(processingWatch);
    release();
    recordingInUse=false;
    activeControls=null;
    publish("idle");
    onFinish();
  }

  function stop(){
    if(stopped)return;
    stopped=true;

    clearInterval(vad);
    clearTimeout(deadline);

    if(recorder.state!=="inactive"){
      try{recorder.stop();stopWatch=setTimeout(()=>{if(!finished){cancelled=true;onError("Microphone did not finish. Please retry.");finish();}},5000);}catch{failed=true;onError("Microphone stopped unexpectedly. Please retry.");finish();}
    }else if(recordingState!=="processing"){
      // onstop may already be queued by the browser; allow it to submit captured audio.
      stopWatch=setTimeout(()=>{if(!finished){onError("Recording stopped unexpectedly. Please retry.");finish();}},5000);
    }
  }

  activeControls={
    pause(){
      if(recorder.state==="recording"){
        recorder.pause();
        publish("paused");
      }
    },

    resume(){
      if(recorder.state==="paused"){
        lastSpeech=performance.now();
        silenceStart=performance.now();
        recorder.resume();
        publish("recording");
      }
    },

    stop,

    cancel(){
      cancelled=true;
      if(recordingState==="processing")finish();else stop();
    }
  };

  recorder.ondataavailable=e=>{
    if(e.data.size>0)chunks.push(e.data);
  };

  recorder.onerror=()=>{
    failed=true;
    onError("Microphone recording failed");
    stop();
  };

  recorder.onstop=async()=>{
    if(finished)return;
    stopped=true;
    release();

    try{
      if(cancelled||failed)return;

      publish("processing");
      onProcessing?.();
      processingWatch=setTimeout(()=>{if(!finished){cancelled=true;onError("Transcription timed out. Please try again.");finish();}},45000);

      const clip=new Blob(chunks,{
        type:recorder.mimeType||"audio/webm"
      });

      if(clip.size<300){
        throw new Error("No usable audio recorded");
      }

      let audio:Blob;
      let filename:string;

      try{
        audio=await toWav(clip);
        filename="speech.wav";

        if(audio.size<3244){
          throw new Error("Recording too short");
        }
      }catch{
        // Use original browser recording if conversion fails.
        // Only one audio file is submitted.
        audio=clip;
        filename=clip.type.includes("mp4")?"speech.mp4":
          clip.type.includes("ogg")?"speech.ogg":"speech.webm";
      }

      const form=new FormData();
      form.append("file",audio,filename);
      form.append(
        "language",
        localStorage.getItem("achara-language")||"en"
      );
      form.append("provider","auto");

      const {data,error}=await supabase.functions.invoke(
        "achara-stt",{body:form}
      );

      if(error||!String(data?.text||"").trim()){
        throw new Error(
          data?.error||
          await functionError(error,"No speech recognized")
        );
      }

      if(!cancelled&&!finished)onText(String(data.text));

    }catch(e){
      if(!cancelled&&!finished)onError(e instanceof Error?e.message:"Transcription failed");
    }finally{
      finish();
    }
  };

  try{
    recorder.onstart=()=>{
      if(stopped||finished)return;
      clearTimeout(startWatch);

      lastSpeech=performance.now();
      silenceStart=performance.now();

      publish("recording");
      onReady?.();

      deadline=setTimeout(stop,60000);
    };

    recorder.start(250);
    startWatch=setTimeout(()=>{if(recordingState==="starting"&&!finished){failed=true;onError("Microphone did not start. Please retry.");stop();}},8000);
    stream.getAudioTracks().forEach(track=>track.addEventListener("ended",()=>{if(!finished&&!stopped)stop();},{once:true}));

    // Local voice-activity detection.
    // Microphone samples are not sent while monitoring silence.
    try{
      context=new AudioContext();

      void context.resume().catch(()=>{});

      const analyser=context.createAnalyser();
      analyser.fftSize=1024;

      context.createMediaStreamSource(stream)
        .connect(analyser);

      const samples=new Float32Array(analyser.fftSize);

      let floor=0.002;
      let consecutive=0;

      vad=setInterval(()=>{
        if(recorder.state!=="recording")return;
        if(context?.state!=="running")return;

        analyser.getFloatTimeDomainData(samples);

        let sum=0;

        for(const sample of samples){
          sum+=sample*sample;
        }

        const rms=Math.sqrt(sum/samples.length);
        const now=performance.now();
        const threshold=Math.max(0.003,Math.min(0.018,floor*2.0));

        if(rms>threshold){
          consecutive++;
          if(consecutive>=2){
            heardSpeech=true;
            lastSpeech=now;
          }
        }else{
          consecutive=0;
          floor=floor*0.95+rms*0.05;

          if(heardSpeech&&now-lastSpeech>3000){
            stop();
          }

          // Keep recording until speech is detected,
          // manual submission, or the maximum duration.
        }
      },80);

    }catch{
      // Manual stop remains available if VAD is unsupported.
    }

    // Duration limit begins when recording actually starts.

    return stop;

  }catch(e){
    finish();
    throw e;
  }
}
