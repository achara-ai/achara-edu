
import {useEffect,useRef,useState} from "react";
import type {Room} from "livekit-client";
import {toast} from "sonner";

type DeviceKind="audioinput"|"videoinput"|"audiooutput";

export default function MeetingSettings({
  room,onClose,children
}:{room:Room;onClose:()=>void;children?:import("react").ReactNode}){

  const [devices,D]=useState<MediaDeviceInfo[]>([]);
  const [selected,S]=useState<Record<DeviceKind,string>>({
    audioinput:"",videoinput:"",audiooutput:""
  });

  const [mode,M]=useState<"idle"|"mic"|"camera">("idle");
  const [level,L]=useState(0);
  const [status,T]=useState("");
  const preview=useRef<HTMLVideoElement>(null);
  const stream=useRef<MediaStream|null>(null);
  const context=useRef<AudioContext|null>(null);
  const interval=useRef<ReturnType<typeof setInterval>>();
  const timeout=useRef<ReturnType<typeof setTimeout>>();
  const generation=useRef(0);
  const speaker=useRef<HTMLAudioElement|null>(null);
  const speakerUrl=useRef("");

  function release(){
    generation.current++;
    clearInterval(interval.current);
    clearTimeout(timeout.current);

    stream.current?.getTracks().forEach(t=>t.stop());
    stream.current=null;

    if(preview.current)preview.current.srcObject=null;

    if(context.current&&context.current.state!=="closed"){
      void context.current.close().catch(()=>{});
    }
    context.current=null;

    speaker.current?.pause();
    speaker.current=null;

    if(speakerUrl.current){
      URL.revokeObjectURL(speakerUrl.current);
      speakerUrl.current="";
    }
  }

  function stopTest(){
    release();
    M("idle");
    L(0);
  }

  async function refresh(){
    try{D(await navigator.mediaDevices.enumerateDevices());}
    catch{T("Unable to enumerate media devices");}
  }

  useEffect(()=>{
    void refresh();

    navigator.mediaDevices?.addEventListener(
      "devicechange",refresh
    );

    return ()=>{
      release();
      navigator.mediaDevices?.removeEventListener(
        "devicechange",refresh
      );
    };
  },[]);

  async function choose(kind:DeviceKind,id:string){
    stopTest();

    try{
      const changed=await room.switchActiveDevice(kind,id);

      if(changed===false){
        throw new Error("Device switch was not successful");
      }

      S(old=>({...old,[kind]:id}));
      T("Device selected");
    }catch{
      T("Unable to select this device in your browser");
    }
  }

  async function test(kind:"mic"|"camera"){
    stopTest();

    const serial=generation.current;
    const deviceId=selected[
      kind==="mic"?"audioinput":"videoinput"
    ];

    try{
      const result=await navigator.mediaDevices.getUserMedia(
        kind==="mic"
        ?{
          audio:deviceId?{deviceId:{exact:deviceId}}:true,
          video:false
        }
        :{
          audio:false,
          video:deviceId?{deviceId:{exact:deviceId}}:true
        }
      );

      if(serial!==generation.current){
        result.getTracks().forEach(t=>t.stop());
        return;
      }

      stream.current=result;
      M(kind);
      void refresh();

      if(kind==="camera"){
        if(preview.current)preview.current.srcObject=result;
        T("Camera test active. Confirm that you can see the preview.");
      }else{
        const ctx=new AudioContext();
        context.current=ctx;
        await ctx.resume();

        if(serial!==generation.current)return;

        const analyser=ctx.createAnalyser();
        analyser.fftSize=1024;

        ctx.createMediaStreamSource(result).connect(analyser);

        const samples=new Float32Array(analyser.fftSize);

        T("Speak normally. The meter should respond.");

        interval.current=setInterval(()=>{
          analyser.getFloatTimeDomainData(samples);
          let sum=0;

          for(const n of samples)sum+=n*n;

          L(Math.min(100,
            Math.sqrt(sum/samples.length)*400
          ));
        },80);
      }

      timeout.current=setTimeout(()=>{
        stopTest();
        T("Device test finished.");
      },10000);

    }catch(e){
      if(serial===generation.current){
        stopTest();
        T("Device unavailable or permission denied");
      }
    }
  }

  async function testSpeaker(){
    stopTest();

    try{
      // Original, gentle test tone. No music or microphone loopback.
      const rate=16000;
      const count=rate;
      const buffer=new ArrayBuffer(44+count*2);
      const v=new DataView(buffer);

      const tag=(o:number,s:string)=>{
        for(let i=0;i<s.length;i++)v.setUint8(o+i,s.charCodeAt(i));
      };

      tag(0,"RIFF");v.setUint32(4,36+count*2,true);
      tag(8,"WAVE");tag(12,"fmt ");
      v.setUint32(16,16,true);
      v.setUint16(20,1,true);
      v.setUint16(22,1,true);
      v.setUint32(24,rate,true);
      v.setUint32(28,rate*2,true);
      v.setUint16(32,2,true);
      v.setUint16(34,16,true);
      tag(36,"data");
      v.setUint32(40,count*2,true);

      for(let i=0;i<count;i++){
        const envelope=Math.sin(Math.PI*i/count);
        v.setInt16(44+2*i,
          Math.sin(2*Math.PI*440*i/rate)*3000*envelope,true);
      }

      speakerUrl.current=URL.createObjectURL(
        new Blob([buffer],{type:"audio/wav"})
      );

      const audio=new Audio(speakerUrl.current) as
        HTMLAudioElement & {
          setSinkId?:(id:string)=>Promise<void>
        };

      speaker.current=audio;

      if(selected.audiooutput&&audio.setSinkId){
        await audio.setSinkId(selected.audiooutput);
      }

      await audio.play();

      T("Speaker test played. Confirm that you heard the tone.");

    }catch{
      T("Speaker test failed or playback was blocked");
    }
  }

  return <section
    role="dialog"
    aria-label="Meeting settings"
    className="absolute inset-0 z-30 bg-black/70 flex items-center justify-center p-4">

    <div className="bg-background border rounded-2xl w-full max-w-lg max-h-full overflow-y-auto p-5 space-y-4">

      <header className="flex items-center justify-between">
        <h2 className="font-semibold text-lg">Audio & Video</h2>

        <button className="border rounded-lg px-3 py-2"
          onClick={onClose}>Done</button>
      </header>

      {children}

      {([
        ["audioinput","Microphone"],
        ["videoinput","Camera"],
        ["audiooutput","Speaker"]
      ] as [DeviceKind,string][]).map(([kind,label])=>
        <label key={kind} className="block text-sm">
          {label}
          <select value={selected[kind]}
            className="block w-full border rounded-xl bg-background p-3 mt-1"
            onChange={e=>void choose(kind,e.target.value)}>
            <option value="" disabled>Choose device</option>
            {devices.filter(d=>d.kind===kind&&d.deviceId)
              .map((d,i)=>
                <option key={d.deviceId} value={d.deviceId}>
                  {d.label||`${label} ${i+1}`}
                </option>
              )}
          </select>
        </label>
      )}

      <div className="flex flex-wrap gap-2">
        <button className="border rounded-lg p-2"
          onClick={()=>void test("mic")}>Test mic</button>

        <button className="border rounded-lg p-2"
          onClick={()=>void test("camera")}>Test camera</button>

        <button className="border rounded-lg p-2"
          onClick={()=>void testSpeaker()}>Test speaker</button>

        <button className="border rounded-lg p-2"
          onClick={stopTest}>Stop test</button>

        <button className="border rounded-lg p-2"
          onClick={()=>void refresh()}>Refresh devices</button>
      </div>

      {mode==="mic"&&
        <div>
          <p className="text-xs">Microphone input level</p>
          <progress className="w-full"
            value={level} max={100}/>
        </div>}

      <video ref={preview}
        autoPlay playsInline muted
        className={"w-full rounded-xl aspect-video bg-black "+
          (mode==="camera"?"block":"hidden")}/>

      <p role="status" className="text-sm text-muted-foreground">
        {status}
      </p>

      <button className="border rounded-xl p-2"
        onClick={()=>void room.startAudio()
          .then(()=>toast.success("Meeting audio enabled"))
          .catch(()=>toast.error("Audio playback unavailable"))}>
        Enable meeting audio
      </button>

      <p className="text-xs text-muted-foreground">
        Tests run locally and do not record or upload media.
        Camera and microphone tests stop automatically after 10 seconds.
        Speaker selection depends on browser support.
      </p>

    </div>
  </section>
}
