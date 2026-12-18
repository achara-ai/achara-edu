
import {gradeQuiz} from "@/lib/quizFeedback";
import {makeVerseQuiz} from "@/lib/gitaVerseQuiz";

import {useEffect,useRef,useState} from "react";
import {useAuth} from "@/contexts/AuthContext";
import {useStudyAudio} from "@/contexts/StudyAudioContext";
import {supabase} from "@/integrations/supabase/client";
import {functionError} from "@/lib/speechPreferences";
import {
  getLanguageName
} from "@/lib/indianLanguages";
import {
  speakLongText,
  stopSpeaking,
  pauseSpeaking,
  resumeSpeaking,
  getSpeechPlaybackState,
  type SpeechPlaybackState
} from "@/components/voice/VoiceButton";
import {toast} from "sonner";
import {
  BookOpen,Bookmark,ChevronLeft,ChevronRight,
  Volume2,Pause,Play,Square,CheckCircle2
} from "lucide-react";

import library from "@/data/gitaComplete.json";
import reviews from "@/data/gitaReviews.json";

type Progress={
  chapter:number;
  verse:number;
  studied:string[];
  versePassed:string[];
  bookmarks:string[];
  passed:number[];
};

const TOTAL=library.reduce(
  (sum,chapter)=>sum+chapter.verses.length,0
);

const button=
  "border rounded-xl px-3 py-2 text-sm "+
  "disabled:opacity-40";

function loadProgress(key:string):Progress{
  const empty={
    chapter:1,verse:1,
    studied:[],versePassed:[],bookmarks:[],passed:[]
  };

  try{
    const saved=JSON.parse(
      localStorage.getItem(key)||"null"
    );

    const chapter=Math.max(
      1,Math.min(18,Number(saved?.chapter)||1)
    );

    const verse=Math.max(
      1,Math.min(
        library[chapter-1].verses.length,
        Number(saved?.verse)||1
      )
    );

    const versePassed=Array.isArray(saved?.versePassed)
      ?saved.versePassed:[];
    
    const firstLocked=library[chapter-1].verses.find(
      v=>!versePassed.includes(v.id)
    )?.number||library[chapter-1].verses.length;

    return {
      chapter,
      verse:Math.min(verse,firstLocked),
      versePassed,
      studied:Array.isArray(saved?.studied)
        ?saved.studied:[],
      bookmarks:Array.isArray(saved?.bookmarks)
        ?saved.bookmarks:[],
      passed:Array.isArray(saved?.passed)
        ?saved.passed:[]
    };

  }catch{return empty;}
}

export default function GitaComplete(){
  const {user}=useAuth();

  return <GitaReader key={user?.id||"guest"}
    owner={user?.id||"guest"}/>;
}

function GitaReader({owner}:{owner:string}){

  const key="achara-gita-complete-v1:"+owner;

  const [progress,P]=useState(()=>loadProgress(key));

  const [screen,S]=useState<
    "chapters"|"reader"|"bookmarks"|"review"|"verseQuiz"
  >("chapters");

  const [videoLanguage,V]=useState(
    ["hi","hinglish"].includes(
      localStorage.getItem("achara-language")||"en"
    )?"hi":"en"
  );

  const [videoError,VE]=useState(false);
  const [showIntro,SI]=useState(false);
  const [roman,R]=useState(true);
  const [meaning,M]=useState("");
  const [meaningLanguage,ML]=useState("en");
  const [busy,B]=useState(false);
  const [answer,A]=useState<number|null>(null);
  const [feedback,F]=useState("");

  const [playback,PB]=useState<SpeechPlaybackState>(
    getSpeechPlaybackState
  );

  const request=useRef(0);
  const activeRequest=useRef(false);

  const cache=useRef(
    new Map<string,string>()
  );

  const video=useRef<HTMLVideoElement>(null);

  const audio=useStudyAudio();

  const chapter=library[progress.chapter-1];
  const verse=chapter.verses[progress.verse-1];

  const studied=new Set(progress.studied);
  const versePassed=new Set(progress.versePassed);
  const verseQuiz=makeVerseQuiz(verse);
  const bookmarks=new Set(progress.bookmarks);

  const chapterCount=chapter.verses.filter(
    v=>versePassed.has(v.id)
  ).length;

  const completed=library.filter(c=>
    c.verses.every(v=>versePassed.has(v.id))&&
    progress.passed.includes(c.number)
  ).length;

  useEffect(()=>{
    function listener(event:Event){
      PB((event as CustomEvent<{
        state:SpeechPlaybackState
      }>).detail.state);
    }

    window.addEventListener(
      "achara:speech-state",listener
    );

    return ()=>{
      request.current++;
      stopSpeaking();

      window.removeEventListener(
        "achara:speech-state",listener
      );
    };
  },[]);

  function save(update:Partial<Progress>){
    P(previous=>{
      const next={...previous,...update};

      try{
        localStorage.setItem(
          key,JSON.stringify(next)
        );
      }catch{
        toast.error("Could not save Gita progress");
      }

      return next;
    });
  }

  function resetView(){
    request.current++;
    activeRequest.current=false;
    stopSpeaking();
    video.current?.pause();
    B(false);
    M("");
    A(null);
    F("");
  }

  function isUnlocked(c:number,v:number){
    return library[c-1].verses
      .slice(0,v-1)
      .every(item=>versePassed.has(item.id));
  }

  function open(c:number,v=1){
    if(!library[c-1]?.verses[v-1])return;

    if(!isUnlocked(c,v)){
      toast.info("Pass the previous shloka assessment first.");
      return;
    }

    resetView();
    save({chapter:c,verse:v});
    S("reader");
  }

  function next(){
    if(!versePassed.has(verse.id)){
      startVerseQuiz();
      return;
    }
    if(progress.verse<chapter.verses.length){
      open(progress.chapter,progress.verse+1);
    }else{
      resetView();
      S("review");
    }
  }

  function previous(){
    if(progress.verse>1){
      open(progress.chapter,progress.verse-1);
    }
  }


  function startVerseQuiz(){
    resetView();

    if(!studied.has(verse.id)){
      save({
        studied:[...progress.studied,verse.id]
      });
    }

    S("verseQuiz");
  }

  function checkVerseQuiz(){
    if(answer===null)return;

    if(!gradeQuiz(answer===verseQuiz.correct)){
      F("Not quite. Review the shloka and try again.");
      return;
    }

    F("Correct! "+verseQuiz.explanation);

    if(!versePassed.has(verse.id)){
      save({
        studied:Array.from(new Set(
          [...progress.studied,verse.id]
        )),
        versePassed:[
          ...progress.versePassed,verse.id
        ]
      });

      toast.success(
        progress.verse===chapter.verses.length
          ?"Chapter review unlocked"
          :"Next shloka unlocked"
      );
    }
  }

  function toggleBookmark(){
    save({
      bookmarks:bookmarks.has(verse.id)
        ?progress.bookmarks.filter(id=>id!==verse.id)
        :[...progress.bookmarks,verse.id]
    });
  }

  async function listen(text:string,language:string){
    video.current?.pause();

    try{
      await speakLongText(text,language);
    }catch(error){
      toast.error(
        error instanceof Error
          ?error.message:"Narration unavailable"
      );
    }
  }

  function pauseOtherAudio(){
    stopSpeaking();
    audio.pauseMusic();
    audio.ambient.stop();
    audio.lofi.stop();
    audio.beats.stop();
  }

  async function explain(){
    if(activeRequest.current)return;

    const language=
      localStorage.getItem("achara-language")||"en";

    const cacheKey=verse.id+":"+language;

    const existing=cache.current.get(cacheKey);

    if(existing){
      ML(language);
      M(existing);
      return;
    }

    const serial=++request.current;
    activeRequest.current=true;

    B(true);
    M("");
    stopSpeaking();

    try{
      const {data,error}=await supabase.functions.invoke(
        "copilot-chat",{
          body:{
            language,
            style:"balanced",
            history:[],
            context:"",
            message:
              `Explain Bhagavad Gita verse ${verse.id} `+
              `according to this source edition, in `+
              `${getLanguageName(language)}. `+
              "Use the supplied Sanskrit text as the reference. "+
              "Provide a concise approximate meaning, "+
              "its literary or philosophical context, "+
              "and a reflective question. "+
              "Distinguish interpretation from translation. "+
              "Acknowledge uncertainty and differing interpretations "+
              "where relevant. Do not invent additional verses. "+
              "Do not present religious beliefs as scientific facts. "+
              "\n\nSanskrit:\n"+verse.text
          }
        }
      );

      if(error||!data?.reply){
        throw new Error(
          data?.error||
          await functionError(error,"Explanation unavailable")
        );
      }

      if(serial!==request.current)return;

      const explanation=String(data.reply).trim();

      if(!explanation)
        throw new Error("Empty explanation");

      // Limit cached explanations to keep memory usage low.
      if(cache.current.size>=60){
        const first=cache.current.keys().next().value;
        if(first)cache.current.delete(first);
      }

      cache.current.set(cacheKey,explanation);

      ML(language);
      M(explanation);

    }catch(error){
      if(serial===request.current){
        toast.error(
          error instanceof Error
            ?error.message:"Could not explain verse"
        );
      }
    }finally{
      if(serial===request.current){
        activeRequest.current=false;
        B(false);
      }
    }
  }

  function assess(){
    if(answer===null)return;

    const correct=Number(
      reviews[progress.chapter-1][2]
    );

    if(!gradeQuiz(answer===correct)){
      F("Review the chapter theme and try again.");
      return;
    }

    F("Correct. Chapter overview check passed.");

    if(!progress.passed.includes(progress.chapter)){
      save({
        passed:[...progress.passed,progress.chapter]
      });
    }
  }

  const chapterQuestion=reviews[
    progress.chapter-1
  ] as [string,string[],number];

  return <section className="space-y-5">

    {/* Course overview */}

    <div className="glass-card rounded-2xl p-5 space-y-3">

      <div className="flex items-center gap-3">
        <BookOpen className="w-8 h-8 text-primary"/>

        <div>
          <h2 className="text-xl font-serif">
            The complete Bhagavad Gita
          </h2>

          <p lang="sa" className="text-muted-foreground">
            श्रीमद्भगवद्गीता
          </p>
        </div>
      </div>

      <p className="text-sm">
        18 chapters · {TOTAL} source entries
      </p>

      <progress data-tone="gita" className="w-full"
        value={versePassed.size} max={TOTAL}/>

      <p className="text-xs text-muted-foreground">
        {versePassed.size} verses passed · {completed}/18
        chapters completed
      </p>

      <div className="flex flex-wrap gap-2">

        <button className={button}
          onClick={()=>open(
            progress.chapter,progress.verse
          )}>
          Continue reading
        </button>

        <button className={button}
          onClick={()=>{
            resetView();S("chapters");
          }}>
          All chapters
        </button>

        <button className={button}
          onClick={()=>{
            resetView();S("bookmarks");
          }}>
          Bookmarks ({bookmarks.size})
        </button>

        <button className={button}
          onClick={()=>SI(value=>!value)}>
          {showIntro?"Hide":"Watch"} introduction
        </button>

      </div>
    </div>

    {/* Preserve the existing introduction videos */}

    {showIntro&&
      <div className="glass-card rounded-2xl p-4 space-y-3">
        <h3 className="font-semibold">
          Introduction to the Bhagavad Gita
        </h3>

        <div className="flex gap-2">
          {["en","hi"].map(lang=>
            <button key={lang}
              className={button+
                (videoLanguage===lang?" ring-2 ring-primary":"")}
              onClick={()=>{
                video.current?.pause();
                VE(false);
                V(lang);
              }}>
              {lang==="en"?"English":"Hindi"}
            </button>
          )}
        </div>

        {!videoError?
          <video
            key={videoLanguage}
            ref={video}
            controls
            playsInline
            preload="metadata"
            className="w-full rounded-xl bg-black"
            src={
              "/courses/gita/videos/intro-"+
              videoLanguage+".mp4"
            }
            onPlay={pauseOtherAudio}
            onError={()=>VE(true)}
          />:
          <p className="text-sm">
            Introduction video unavailable.
            You can continue reading all chapters.
          </p>
        }
      </div>
    }

    {/* Chapter library */}

    {screen==="chapters"&&
      <div className="space-y-3">

        <h3 className="text-lg font-semibold">
          Chapter library
        </h3>

        {library.map(c=>{
          const count=c.verses.filter(
            v=>versePassed.has(v.id)
          ).length;

          const done=count===c.verses.length&&
            progress.passed.includes(c.number);

          const nextVerse=c.verses.find(
            v=>!versePassed.has(v.id)
          )?.number||1;

          return <button
            key={c.number}
            onClick={()=>open(c.number,nextVerse)}
            className="glass-card rounded-2xl p-4 w-full text-left space-y-2">

            <div className="flex items-center gap-3">

              <div className="rounded-xl bg-primary/10 p-3 font-semibold">
                {String(c.number).padStart(2,"0")}
              </div>

              <div className="flex-1">
                <strong>{c.title}</strong>

                <p lang="sa" className="text-sm">
                  {c.sanskritTitle}
                </p>

                <p className="text-xs text-muted-foreground">
                  {c.theme}
                </p>
              </div>

              {done?
                <CheckCircle2 className="text-primary"/>:
                <ChevronRight className="w-5 h-5"/>
              }

            </div>

            <progress data-tone="gita" className="w-full"
              value={count} max={c.verses.length}/>

            <p className="text-xs text-muted-foreground">
              {count}/{c.verses.length} assessments passed
            </p>

          </button>;
        })}
      </div>
    }

    {/* Verse reader */}

    {screen==="reader"&&
      <article className="glass-card rounded-2xl p-5 space-y-5">

        <p className="text-xs text-primary">
          Chapter {chapter.number} · {chapter.title}
        </p>

        <div className="flex items-center justify-between gap-2">
          <h3 className="text-xl font-serif">
            Verse {verse.id}
          </h3>

          <button
            className={button}
            onClick={toggleBookmark}
            aria-label={
              bookmarks.has(verse.id)
                ?"Remove bookmark":"Bookmark verse"
            }>

            <Bookmark className="w-5 h-5"
              fill={
                bookmarks.has(verse.id)
                  ?"currentColor":"none"
              }/>

          </button>
        </div>

        <label className="block text-sm">
          Jump to verse

          <select
            value={progress.verse}
            onChange={e=>open(
              chapter.number,+e.target.value
            )}
            className="w-full border rounded-xl bg-background p-3 mt-1">

            {chapter.verses.map(v=>
              <option key={v.id} value={v.number}
                disabled={!isUnlocked(chapter.number,v.number)}>
                {v.id}
                {versePassed.has(v.id)?" — Passed":
                  !isUnlocked(chapter.number,v.number)
                    ?" — Locked":""}
              </option>
            )}

          </select>
        </label>

        <div className="rounded-2xl bg-primary/5 p-5">
          <p lang="sa"
            className="text-xl md:text-2xl leading-loose whitespace-pre-wrap text-center">

            {verse.text}

          </p>
        </div>

        <button className={button}
          onClick={()=>R(value=>!value)}>
          {roman?"Hide":"Show"} Roman transliteration
        </button>

        {roman&&
          <div className="border rounded-xl p-4">
            <p className="text-xs text-muted-foreground mb-2">
              Mechanical transliteration
            </p>

            <p className="leading-relaxed whitespace-pre-wrap">
              {verse.roman}
            </p>
          </div>
        }

        <button
          className="flex items-center gap-2 bg-primary text-primary-foreground rounded-xl p-3"
          onClick={()=>void listen(
            verse.text.replace(
              /[।॥]*\s*\d+\.\d+\s*[।॥]*\s*$/,
              "॥"
            ),
            "hi-IN"
          )}>

          <Volume2 className="w-4 h-4"/>
          Listen to Sanskrit verse

        </button>

        <p className="text-xs text-muted-foreground">
          AI narration is an approximate reading, not
          verified traditional Sanskrit recitation.
        </p>

        {playback!=="idle"&&
          <div className="flex flex-wrap gap-2">

            {(playback==="playing"||
              playback==="paused")&&

              <button className={button}
                onClick={()=>{
                  if(playback==="paused"){
                    void resumeSpeaking().catch(
                      ()=>toast.error("Resume failed")
                    );
                  }else{
                    pauseSpeaking();
                  }
                }}>

                <span className="flex items-center gap-1">

                  {playback==="paused"?
                    <Play className="w-4 h-4"/>:
                    <Pause className="w-4 h-4"/>}

                  {playback==="paused"?"Resume":"Pause"}

                </span>
              </button>
            }

            <button className={button}
              onClick={()=>stopSpeaking()}>
              <span className="flex items-center gap-1">
                <Square className="w-4 h-4"/>
                Stop
              </span>
            </button>

          </div>
        }

        {/* Language-aware meaning */}

        <section className="border-t pt-4 space-y-3">
          <h3 className="font-semibold">
            Meaning and reflection
          </h3>

          <button
            className="border rounded-xl p-3 w-full disabled:opacity-40"
            disabled={busy}
            onClick={()=>void explain()}>

            {busy?"Preparing explanation…":
              "Explain in "+getLanguageName(
                localStorage.getItem(
                  "achara-language"
                )||"en"
              )}

          </button>

          {meaning&&
            <>
              <p className="text-xs text-muted-foreground">
                AI-generated explanation · Not an authoritative
                translation
              </p>

              <div className="text-sm leading-relaxed whitespace-pre-wrap">
                {meaning}
              </div>

              <button className={button}
                onClick={()=>void listen(
                  meaning,meaningLanguage
                )}>
                Listen to explanation
              </button>
            </>
          }

        </section>

        <button
          className={
            "w-full rounded-xl p-3 "+
            (versePassed.has(verse.id)
              ?"bg-primary/10 text-primary":
              "bg-primary text-primary-foreground")
          }
          onClick={startVerseQuiz}>

          {versePassed.has(verse.id)
            ?"✓ Assessment passed — Review":
            "Finish learning and take assessment"}

        </button>

        <div className="flex justify-between gap-2">

          <button className={button}
            disabled={progress.verse===1}
            onClick={previous}>
            <span className="flex items-center gap-1">
              <ChevronLeft className="w-4 h-4"/>
              Previous
            </span>
          </button>

          <button className={button}
            onClick={next}>
            <span className="flex items-center gap-1">
              {!versePassed.has(verse.id)
                ?"Take assessment":
                progress.verse===chapter.verses.length
                  ?"Chapter review":"Next verse"}
              <ChevronRight className="w-4 h-4"/>
            </span>
          </button>

        </div>

      </article>
    }


    {screen==="verseQuiz"&&
      <article className="glass-card rounded-2xl p-5 space-y-4">

        <p className="text-xs text-primary">
          Chapter {chapter.number} · Shloka {verse.number}
        </p>

        <h3 className="text-xl font-serif">
          Shloka assessment
        </h3>

        <p className="text-sm text-muted-foreground">
          Pass this assessment to unlock the next shloka.
        </p>

        <p className="font-semibold whitespace-pre-wrap leading-relaxed">
          {verseQuiz.question}
        </p>

        {verseQuiz.options.map((option,i)=>
          <button key={i}
            onClick={()=>{A(i);F("");}}
            className={
              "block w-full border rounded-xl p-3 text-left "+
              (answer===i?"ring-2 ring-primary":"")
            }>
            {option}
          </button>
        )}

        <button
          className="w-full bg-primary text-primary-foreground rounded-xl p-3 disabled:opacity-40"
          disabled={answer===null}
          onClick={checkVerseQuiz}>
          Check answer
        </button>

        {feedback&&
          <p role="status" className="text-sm leading-relaxed">
            {feedback}
          </p>}

        {versePassed.has(verse.id)&&
          <div className="border rounded-xl p-4 space-y-3">

            <p className="font-medium text-primary">
              ✓ Assessment passed
            </p>

            <button
              className="w-full bg-primary text-primary-foreground rounded-xl p-3"
              onClick={next}>
              {progress.verse===chapter.verses.length
                ?"Start chapter review":
                "Continue to next shloka"}
            </button>

          </div>}

        <button className={button}
          onClick={()=>open(
            chapter.number,verse.number
          )}>
          Review shloka
        </button>

      </article>}

    {/* Chapter assessment */}

    {screen==="review"&&
      <article className="glass-card rounded-2xl p-5 space-y-4">

        <h3 className="font-serif text-xl">
          Chapter {chapter.number} review
        </h3>

        <p className="text-sm">
          {chapterCount}/{chapter.verses.length}
          {" "}verse assessments passed.
        </p>

        <p className="font-semibold">
          {chapterQuestion[0]}
        </p>

        {chapterQuestion[1].map((option,i)=>
          <button
            key={i}
            className={
              "block w-full border rounded-xl p-3 text-left "+
              (answer===i?"ring-2 ring-primary":"")
            }
            onClick={()=>{A(i);F("");}}>

            {option}

          </button>
        )}

        <button className={button}
          disabled={answer===null}
          onClick={assess}>
          Check answer
        </button>

        {feedback&&<p role="status">{feedback}</p>}

        {chapterCount===chapter.verses.length&&
          progress.passed.includes(chapter.number)&&

          <p className="text-primary font-medium">
            Chapter completed.
          </p>
        }

        <p className="text-xs text-muted-foreground">
          This is a basic chapter-theme check, not a
          comprehensive assessment of spiritual or
          philosophical understanding.
        </p>

        <div className="flex flex-wrap gap-2">
          <button className={button}
            onClick={()=>open(
              chapter.number,
              chapter.verses.find(
                v=>!versePassed.has(v.id)
              )?.number||1
            )}>
            Review chapter
          </button>

          {chapter.number<18&&
            <button className={button}
              onClick={()=>open(chapter.number+1)}>
              Next chapter
            </button>
          }

          <button className={button}
            onClick={()=>S("chapters")}>
            Chapter library
          </button>
        </div>

      </article>
    }

    {/* Bookmarks */}

    {screen==="bookmarks"&&
      <section className="space-y-3">

        <h3 className="font-semibold">
          Your bookmarked verses
        </h3>

        {bookmarks.size===0&&
          <p className="text-sm text-muted-foreground">
            No bookmarks yet.
          </p>
        }

        {library.flatMap(c=>
          c.verses.filter(
            v=>bookmarks.has(v.id)
          ).map(v=>
            <button
              key={v.id}
              onClick={()=>open(c.number,v.number)}
              className="glass-card rounded-xl p-4 w-full text-left">

              <strong>{v.id} · {c.title}</strong>

              <p lang="sa" className="text-sm mt-2 line-clamp-2">
                {v.text}
              </p>

            </button>
          )
        )}

      </section>
    }

    <footer className="text-xs text-muted-foreground space-y-2">
      <p>
        Sanskrit source edition: gita/gita.
        Chapter 13 includes an additional introductory verse.
        Numbering follows that edition.
      </p>

      <a
        href="https://github.com/gita/gita"
        target="_blank"
        rel="noreferrer"
        className="underline">
        Original text source
      </a>

      <p>
        Reading and reflection are optional.
        Progress is saved on this device.
      </p>
    </footer>

  </section>;
}
