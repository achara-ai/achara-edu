import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useBinauralBeats } from "@/hooks/useBinauralBeats";
import { useAmbientSounds } from "@/hooks/useAmbientSounds";
import { useLofiPlayer } from "@/hooks/useLofiPlayer";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";

export const MUSIC_CACHE = "achara-study-music-originals-v2";

export interface StudyTrack {
  id: string;
  title: string;
  detail: string;
  src: string;
  loop?: boolean;
}

export const studyTracks: StudyTrack[] = [
  {
    "id": "limitless-focus",
    "title": "Limitless Focus — Super Concentration",
    "detail": "40 Hz gamma · 2 hr",
    "src": "/music/originals/limitless-focus.mp3"
  },
  {
    "id": "intense-study",
    "title": "Intense Study",
    "detail": "40 Hz gamma · 2 hr 1 min",
    "src": "/music/originals/intense-study.mp3"
  },
  {
    "id": "limitless-waves",
    "title": "Limitless Focus — Work & Study",
    "detail": "40 Hz gamma · 2 hr 7 min",
    "src": "/music/originals/limitless-waves.mp3"
  },
  {
    "id": "quantum-focus",
    "title": "Quantum Focus",
    "detail": "Binaural beats · 1 hr 30 min",
    "src": "/music/originals/quantum-focus.mp3"
  },
  {
    "id": "pure-focus",
    "title": "Pure 40 Hz Focus",
    "detail": "40 Hz binaural beats · 30 min",
    "src": "/music/originals/pure-focus.mp3"
  },
  {
    "id": "deep-focus",
    "title": "Deep Concentration",
    "detail": "40 Hz gamma · 2 hr 18 min",
    "src": "/music/originals/deep-focus.mp3"
  },
  {
    "id": "exam-focus",
    "title": "Exam Study",
    "detail": "40 Hz gamma · 2 hr",
    "src": "/music/originals/exam-focus.mp3"
  },
  {
    "id": "brainwave-focus",
    "title": "Gamma Brainwave Study",
    "detail": "40 Hz gamma · 4 hr 20 min",
    "src": "/music/originals/brainwave-focus.mp3"
  }
];

interface StudyAudioContextValue {
  tracks: StudyTrack[];
  currentId: string | null;
  playing: boolean;
  musicRequested: boolean;
  startTrack: (track: StudyTrack) => Promise<boolean>;
  nextTrack: () => Promise<StudyTrack | null>;
  previousTrack: () => Promise<StudyTrack | null>;
  available: Set<string>;
  savedOffline: Set<string>;
  savingId: string | null;
  removingId: string | null;
  checkingTracks: boolean;
  playTrack: (track: StudyTrack) => Promise<void>;
  pauseMusic:()=>void;
  resumeMusic:()=>Promise<boolean>;
  setMusicVolume:(value:number)=>void;
  saveOffline: (track: StudyTrack) => Promise<void>;
  removeOffline: (track: StudyTrack) => Promise<void>;
  beats: ReturnType<typeof useBinauralBeats>;
  ambient: ReturnType<typeof useAmbientSounds>;
  lofi: ReturnType<typeof useLofiPlayer>;
}

const StudyAudioContext = createContext<StudyAudioContextValue | null>(null);

/**
 * App-level audio host. Lives above the router so study music keeps playing
 * when the user navigates away from the music page or backgrounds the app.
 */
const StudyAudioProvider = ({ children }: { children: ReactNode }) => {
  const beats = useBinauralBeats();
  const ambient = useAmbientSounds();
  const lofi = useLofiPlayer();
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const objectUrlRef = useRef<string | null>(null);
  const [tracks,setTracks] = useState<StudyTrack[]>(studyTracks);
  const [currentId, setCurrentId] = useState<string | null>(null);
  const [playing, setPlaying] = useState(false);
  const [musicRequested, setMusicRequested] = useState(false);
  const desired = useRef(false);
  const priority = useRef({mic:false,speech:false});
  const selection = useRef<string|null>(null);
  const requestVersion = useRef(0);
  const setWanted = useCallback((wanted:boolean) => {
    desired.current=wanted;setMusicRequested(wanted);
  }, []);
  const [available, setAvailable] = useState<Set<string>>(() => new Set());
  const [savedOffline, setSavedOffline] = useState<Set<string>>(() => new Set());
  const [savingId, setSavingId] = useState<string | null>(null);
  const [checkingTracks, setCheckingTracks] = useState(true);
  const [removingId, setRemovingId] = useState<string | null>(null);
  const { user } = useAuth();

  useEffect(() => {
    const update = () => {
      const a=audioRef.current;
      if(!a || !a.src || !selection.current) return;
      if(priority.current.mic || priority.current.speech) a.pause();
      else if(desired.current && a.paused) {
        void a.play().catch(() => {
          if(priority.current.mic || priority.current.speech || !desired.current) return;
          setWanted(false);toast.error("Tap Play to resume music");
        });
      }
    };
    const onSpeech=(e:Event)=>{priority.current.speech=Boolean((e as CustomEvent).detail);update();};
    const onMic=(e:Event)=>{priority.current.mic=(e as CustomEvent).detail!=="idle";update();};
    const onMeeting=()=>{setWanted(false);audioRef.current?.pause();};
    window.addEventListener("achara:audio-priority",onSpeech);
    window.addEventListener("achara:mic-state",onMic);
    window.addEventListener("achara:meeting-join",onMeeting);
    return ()=>{
      window.removeEventListener("achara:audio-priority",onSpeech);
      window.removeEventListener("achara:mic-state",onMic);
      window.removeEventListener("achara:meeting-join",onMeeting);
    };
  },[setWanted]);
  const getAudio = useCallback(() => {
    if (!audioRef.current) {
      const audio = new Audio();
      audio.preload = "metadata";
      const saved=localStorage.getItem("achara-music-volume");
      audio.volume=saved===null?0.35:Math.max(0,Math.min(1,Number(saved)||0));
      audio.addEventListener("loadedmetadata", () => {
        const id=selection.current;
        if(id)setAvailable(previous=>new Set(previous).add(id));
      });
      audio.addEventListener("play", () => {
        if(!desired.current || priority.current.mic || priority.current.speech) {audio.pause();return;}
        setPlaying(true);
      });
      audio.addEventListener("pause", () => setPlaying(false));
      audio.addEventListener("ended", () => {setPlaying(false);setWanted(false);});
      audio.addEventListener("error", () => {
        setPlaying(false);setWanted(false);
        const id=selection.current;
        if(id)setAvailable(previous=>{const next=new Set(previous);next.delete(id);return next;});
        const code=audio.error?.code;
        toast.error(`This recording could not be played${code?` (media error ${code})`:""}. Check its audio file and retry.`);
      });
      audioRef.current = audio;
    }
    return audioRef.current;
  }, [setWanted]);

  useEffect(() => {
    let cancelled = false;
    const checkTracks = async () => {
      const present = new Set<string>();
      const cached = new Set<string>();
      const availableAudio = async (src:string) => {
        let saved=false,online=false;
        try { const cache=await caches.open(MUSIC_CACHE);saved=!!(await cache.match(src)); } catch { /* optional offline cache */ }
        const controller=new AbortController(); const timeout=window.setTimeout(()=>controller.abort(),15000);
        try {
          const response=await fetch(src,{method:"GET",headers:{Range:"bytes=0-1023"},cache:"no-store",signal:controller.signal});
          const type=(response.headers.get("content-type")||"").toLowerCase();
          online=response.ok&&(type.startsWith("audio/")||type.startsWith("application/octet-stream"));
          // Do not buffer a complete multi-hour recording to check availability.
          if(response.body)void response.body.cancel().catch(()=>{});
        } catch { /* A probe failure does not prevent direct playback. */ } finally {window.clearTimeout(timeout);}
        return {saved,online};
      };
      const resolved=await Promise.all(studyTracks.map(async track=>{
        const original=await availableAudio(track.src);
        if(original.saved||original.online)present.add(track.id);
        if(original.saved)cached.add(track.id);
        return track;
      }));
      if (!cancelled) {
        setTracks(resolved);
        setAvailable(previous=>new Set([...previous,...present]));
        setSavedOffline(cached);
        setCheckingTracks(false);
      }
    };
    void checkTracks();
    return () => { cancelled = true; };
  }, []);

  useEffect(() => () => {
    audioRef.current?.pause();
    if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
  }, []);

  /**
   * Keeps the offline library in step across devices: saved tracks from this
   * account download here in the background, and tracks saved offline here are
   * recorded on the account so other devices pick them up.
   */
  const syncLibrary = useCallback(async (userId: string) => {
    try {
      const { data, error } = await supabase
        .from("music_library")
        .select("track_id,saved")
        .eq("user_id", userId);
      if (error) return;
      const dbSaved = new Set(
        (data ?? [])
          .filter((row) => row.saved && tracks.some((track) => track.id === row.track_id))
          .map((row) => row.track_id as string),
      );
      const cache = await caches.open(MUSIC_CACHE);
      const cachedIds = new Set<string>();
      for (const track of tracks) {
        if (await cache.match(track.src)) cachedIds.add(track.id);
      }
      setSavedOffline(cachedIds);
      const localOnly = [...cachedIds].filter((id) => !dbSaved.has(id));
      if (localOnly.length) {
        await supabase.from("music_library").upsert(
          localOnly.map((trackId) => ({ user_id: userId, track_id: trackId, saved: true })),
          { onConflict: "user_id,track_id" },
        );
      }
    } catch {
      // Sync is best-effort; offline listening keeps working from Cache Storage.
    }
  }, [tracks]);

  useEffect(() => {
    if (!user || checkingTracks) return;
    void syncLibrary(user.id);
  }, [user, syncLibrary, checkingTracks]);

  const updateMediaSession = useCallback((track: StudyTrack) => {
    if (!("mediaSession" in navigator)) return;
    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: track.title,
        artist: "Āchāra · Focus Music",
        artwork: [{ src: "/favicon.png", sizes: "512x512", type: "image/png" }],
      });

    } catch {
      // MediaSession is optional; playback works without it.
    }
  }, []);

  const pauseMusic=useCallback(()=>{
    setWanted(false);audioRef.current?.pause();setPlaying(false);
  },[setWanted]);

  const tryPlayback=useCallback(async (audio:HTMLAudioElement, version:number):Promise<boolean>=>{
    if(version!==requestVersion.current || !desired.current) return false;
    if(priority.current.mic || priority.current.speech) return true; // queued until narration/recording ends
    try {
      await audio.play();
      return version===requestVersion.current && desired.current;
    } catch {
      if(version!==requestVersion.current || !desired.current)return false;
      if(priority.current.mic || priority.current.speech)return true;
      setWanted(false);setPlaying(false);toast.error("Could not play this track. Tap Play to try again.");return false;
    }
  },[setWanted]);

  const resumeMusic=useCallback(async()=>{
    const audio=audioRef.current;
    if(!audio?.src||!selection.current)return false;
    setWanted(true);return tryPlayback(audio,requestVersion.current);
  },[setWanted,tryPlayback]);

  // Explicit playback is idempotent; the playlist button alone toggles.
  const startTrack=useCallback(async(track:StudyTrack):Promise<boolean>=>{
    const audio=getAudio();
    if(selection.current===track.id && audio.src && !audio.error) return resumeMusic();
    const version=++requestVersion.current;
    setWanted(false);audio.pause();setPlaying(false);
    selection.current=null;setCurrentId(null);
    setWanted(true);
    try {
      let source=track.src;
      // Stream the original file online; only load a large offline blob when offline.
      let offlineUrl:string|null=null;
      if(!navigator.onLine){
        const cache=await caches.open(MUSIC_CACHE);const cached=await cache.match(track.src);
        if(!cached)throw new Error("Save this track for offline listening first");
        offlineUrl=URL.createObjectURL(await cached.blob());source=offlineUrl;
      }
      if(version!==requestVersion.current || !desired.current){if(offlineUrl)URL.revokeObjectURL(offlineUrl);return false;}
      const previousUrl=objectUrlRef.current;objectUrlRef.current=offlineUrl;
      selection.current=track.id;setCurrentId(track.id);
      audio.loop=false;audio.src=source;audio.load();
      if(previousUrl)URL.revokeObjectURL(previousUrl);
      updateMediaSession(track);
      return await tryPlayback(audio,version);
    } catch(error) {
      if(version===requestVersion.current){setWanted(false);setPlaying(false);toast.error(error instanceof Error?error.message:"Could not play this track");}
      return false;
    }
  },[getAudio,resumeMusic,setWanted,tryPlayback,updateMediaSession]);

  const playTrack=useCallback(async(track:StudyTrack)=>{
    if(selection.current===track.id && desired.current){pauseMusic();return;}
    await startTrack(track);
  },[pauseMusic,startTrack]);

  const stepTrack=useCallback(async(direction:number):Promise<StudyTrack|null>=>{
    const list=tracks;
    if(!list.length)return null;
    const index=list.findIndex(t=>t.id===selection.current);
    const target=list[index<0?(direction>0?0:list.length-1):(index+direction+list.length)%list.length];
    return await startTrack(target)?target:null;
  },[tracks,startTrack]);
  const nextTrack=useCallback(()=>stepTrack(1),[stepTrack]);
  const previousTrack=useCallback(()=>stepTrack(-1),[stepTrack]);

  useEffect(()=>{
    if(!("mediaSession" in navigator))return;
    const handlers: [MediaSessionAction,MediaSessionActionHandler][]=[
      ["play",()=>{void resumeMusic();}],["pause",pauseMusic],["stop",pauseMusic],
      ["nexttrack",()=>{void nextTrack();}],["previoustrack",()=>{void previousTrack();}]
    ];
    for(const [action,handler] of handlers){try{navigator.mediaSession.setActionHandler(action,handler);}catch{/* optional */}}
    return ()=>{for(const [action] of handlers){try{navigator.mediaSession.setActionHandler(action,null);}catch{/* optional */}}};
  },[resumeMusic,pauseMusic,nextTrack,previousTrack]);

  const setMusicVolume=useCallback((value:number)=>{const volume=Math.max(0,Math.min(1,value));
      getAudio().volume=volume;
      localStorage.setItem("achara-music-volume",String(volume));},[getAudio]);

  const saveOffline = useCallback(async (track: StudyTrack) => {
    if (!navigator.onLine) {
      toast.error("Connect to the internet to save this track");
      return;
    }
    setSavingId(track.id);
    try {
      const response = await fetch(track.src);
      if (!response.ok || !response.headers.get("content-type")?.startsWith("audio/")) {
        throw new Error("Track audio is not available");
      }
      const cache = await caches.open(MUSIC_CACHE);
      await cache.put(track.src, response.clone());
      setSavedOffline((previous) => new Set(previous).add(track.id));
      setAvailable((previous) => new Set(previous).add(track.id));
      if (user) {
        await supabase.from("music_library").upsert(
          { user_id: user.id, track_id: track.id, saved: true },
          { onConflict: "user_id,track_id" },
        );
      }
      toast.success("Saved for offline listening");
    } catch {
      toast.error("Could not save this track offline");
    } finally {
      setSavingId(null);
    }
  }, [user]);

  const removeOffline = useCallback(async (track: StudyTrack) => {
    setRemovingId(track.id);
    try {
      const cache = await caches.open(MUSIC_CACHE);
      await cache.delete(track.src);
      setSavedOffline((previous) => {
        const next = new Set(previous);
        next.delete(track.id);
        return next;
      });
      if (user) {
        await supabase.from("music_library").upsert(
          { user_id: user.id, track_id: track.id, saved: false },
          { onConflict: "user_id,track_id" },
        );
      }
      toast.success("Removed from offline listening");
    } catch {
      toast.error("Could not remove this track");
    } finally {
      setRemovingId(null);
    }
  }, [user]);

  const value = useMemo<StudyAudioContextValue>(() => ({
    tracks,
    currentId,
    playing,
    musicRequested,
    startTrack,
    nextTrack,
    previousTrack,
    available,
    savedOffline,
    savingId,
    removingId,
    checkingTracks,
    playTrack,
    pauseMusic,
    resumeMusic,
    setMusicVolume,
    saveOffline,
    removeOffline,
    beats,
    ambient,
    lofi,
  }), [tracks, currentId, playing, musicRequested, startTrack, nextTrack, previousTrack, available, savedOffline, savingId, removingId, checkingTracks, playTrack, pauseMusic, resumeMusic, setMusicVolume, saveOffline, removeOffline, beats, ambient, lofi]);

  return (
    <StudyAudioContext.Provider value={value}>
      {children}
    </StudyAudioContext.Provider>
  );
};

export const useStudyAudio = () => {
  const context = useContext(StudyAudioContext);
  if (!context) throw new Error("useStudyAudio must be used within StudyAudioProvider");
  return context;
};

export default StudyAudioProvider;
