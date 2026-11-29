import { shouldSpeak } from "@/lib/speechPreferences";
import { speakLongText } from "@/components/voice/VoiceButton";
import { useState, useEffect, useMemo, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Link } from "react-router-dom";
import AppLayout from "@/components/layout/AppLayout";
import StudyCard from "@/components/study/StudyCard";
import VoiceButton, { speakEducational, stopSpeaking } from "@/components/voice/VoiceButton";
import { playSound, soundEffectsEnabled } from "@/lib/soundEffects";
import GeneratedContent from "@/components/study/GeneratedContent";
import { Camera, Keyboard, Sparkles, Loader2, History, Trash2, ArrowLeft, Search, Clock, Calendar, FileText, ChevronRight, X, Bookmark, Download, Share2, FolderOpen, Tag, Plus, Check, RefreshCw, AlertTriangle, Upload, Paperclip, CircleAlert, CheckCircle2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";
import { FunctionsHttpError } from "@supabase/supabase-js";
import { prepareFileForSummary, SUMMARIZER_ACCEPT, type PreparedFile } from "@/lib/notesFiles";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { format } from "date-fns";
import SEO from "@/components/SEO";
import { getLanguageLocale } from "@/lib/indianLanguages";


const GENERATION_STEPS = [
  "Connecting to AI...",
  "Analyzing your topic...",
  "Generating content...",
  "Formatting output...",
  "Almost done...",
];

const SUMMARY_STEPS = [
  "Preparing your files...",
  "Reading your notes...",
  "Finding the key ideas...",
  "Writing your summary...",
  "Almost done...",
];

// Spoken status messages per language
const SPEECH: Record<string, { got: (t: string) => string; generating: (k: string, t: string) => string; ready: (k: string) => string }> = {
  en: {
    got: (t) => `Got it. You want to study ${t}.`,
    generating: (k, t) => `Generating ${k} about ${t}. Please wait.`,
    ready: (k) => `Your ${k} is ready. Scroll down to view it.`,
  },
  hi: {
    got: (t) => `ठीक है। आप ${t} पढ़ना चाहते हैं।`,
    generating: (k, t) => `${t} पर ${k} तैयार किया जा रहा है। कृपया प्रतीक्षा करें।`,
    ready: (k) => `आपका ${k} तैयार है। देखने के लिए नीचे जाएँ।`,
  },
  kn: {
    got: (t) => `ಸರಿ. ನೀವು ${t} ಅಧ್ಯಯನ ಮಾಡಲು ಬಯಸುತ್ತೀರಿ.`,
    generating: (k, t) => `${t} ಬಗ್ಗೆ ${k} ಸಿದ್ಧಪಡಿಸಲಾಗುತ್ತಿದೆ. ದಯವಿಟ್ಟು ನಿರೀಕ್ಷಿಸಿ.`,
    ready: (k) => `ನಿಮ್ಮ ${k} ಸಿದ್ಧವಾಗಿದೆ. ನೋಡಲು ಕೆಳಗೆ ಸ್ಕ್ರೋಲ್ ಮಾಡಿ.`,
  },
  ta: {
    got: (t) => `சரி. நீங்கள் ${t} படிக்க விரும்புகிறீர்கள்.`,
    generating: (k, t) => `${t} பற்றி ${k} தயாராகிறது. சற்று காத்திருங்கள்.`,
    ready: (k) => `உங்கள் ${k} தயார். பார்க்க கீழே செல்லுங்கள்.`,
  },
  te: {
    got: (t) => `సరే. మీరు ${t} చదవాలనుకుంటున్నారు.`,
    generating: (k, t) => `${t} గురించి ${k} సిద్ధమవుతోంది. దయచేసి వేచి ఉండండి.`,
    ready: (k) => `మీ ${k} సిద్ధంగా ఉంది. చూడటానికి కిందకి స్క్రోల్ చేయండి.`,
  },
  gu: {
    got: (t) => `બરાબર. તમે ${t} વિશે અભ્યાસ કરવા માંગો છો.`,
    generating: (k, t) => `${t} વિશે ${k} તૈયાર થઈ રહ્યા છે.`,
    ready: (k) => `તમારા ${k} તૈયાર છે. નીચે જુઓ.`,
  },
  pa: {
    got: (t) => `ਠੀਕ ਹੈ। ਤੁਸੀਂ ${t} ਬਾਰੇ ਪੜ੍ਹਨਾ ਚਾਹੁੰਦੇ ਹੋ।`,
    generating: (k, t) => `${t} ਬਾਰੇ ${k} ਤਿਆਰ ਕੀਤੇ ਜਾ ਰਹੇ ਹਨ।`,
    ready: (k) => `ਤੁਹਾਡੇ ${k} ਤਿਆਰ ਹਨ। ਹੇਠਾਂ ਦੇਖੋ।`,
  },
  or: {
    got: (t) => `ଠିକ୍ ଅଛି। ଆପଣ ${t} ବିଷୟରେ ପଢ଼ିବାକୁ ଚାହୁଁଛନ୍ତି।`,
    generating: (k, t) => `${t} ବିଷୟରେ ${k} ପ୍ରସ୍ତୁତ ହେଉଛି।`,
    ready: (k) => `ଆପଣଙ୍କ ${k} ପ୍ରସ୍ତୁତ। ତଳେ ଦେଖନ୍ତୁ।`,
  },
};

// Study type names per language
const TYPE_NAMES: Record<string, Record<string, string>> = {
  en: { notes: "notes", flashcards: "flashcards", mindmap: "mind map", flowchart: "flowchart", diagram: "diagram", summarizer: "summary" },
  hi: { notes: "नोट्स", flashcards: "फ्लैशकार्ड", mindmap: "माइंड मैप", flowchart: "फ्लोचार्ट", diagram: "आरेख", summarizer: "सारांश" },
  kn: { notes: "ಟಿಪ್ಪಣಿಗಳು", flashcards: "ಫ್ಲ್ಯಾಶ್‌ಕಾರ್ಡ್‌ಗಳು", mindmap: "ಮೈಂಡ್ ಮ್ಯಾಪ್", flowchart: "ಫ್ಲೋಚಾರ್ಟ್", diagram: "ರೇಖಾಚಿತ್ರ", summarizer: "ಸಾರಾಂಶ" },
  ta: { notes: "குறிப்புகள்", flashcards: "ஃபிளாஷ்கார்டுகள்", mindmap: "மைண்ட் மேப்", flowchart: "ஓட்டப்படம்", diagram: "படம்", summarizer: "சுருக்கம்" },
  te: { notes: "నోట్స్", flashcards: "ఫ్లాష్‌కార్డ్‌లు", mindmap: "మైండ్ మ్యాప్", flowchart: "ఫ్లోచార్ట్", diagram: "చిత్రం", summarizer: "సారాంశం" },
  gu: { notes: "નોંધો", flashcards: "ફ્લેશકાર્ડ", mindmap: "માઇન્ડ મેપ", flowchart: "ફ્લોચાર્ટ", diagram: "આકૃતિ", summarizer: "સારાંશ" },
  pa: { notes: "ਨੋਟਸ", flashcards: "ਫਲੈਸ਼ਕਾਰਡ", mindmap: "ਮਾਈਂਡ ਮੈਪ", flowchart: "ਫਲੋਚਾਰਟ", diagram: "ਚਿੱਤਰ", summarizer: "ਸਾਰ" },
  or: { notes: "ନୋଟ୍ସ", flashcards: "ଫ୍ଲାସ୍ କାର୍ଡ", mindmap: "ମାଇଣ୍ଡ ମ୍ୟାପ୍", flowchart: "ଫ୍ଲୋଚାର୍ଟ", diagram: "ଚିତ୍ର", summarizer: "ସାରାଂଶ" },
};

type StudyType = "notes" | "flashcards" | "mindmap" | "flowchart" | "diagram" | "summarizer";
type InputMode = "voice" | "text" | "camera";
type FileStatus = "pending" | "processing" | "ready" | "error";

interface NoteFileStatus {
  key: string;
  status: FileStatus;
  message?: string;
}


interface HistoryItem {
  id: string;
  topic: string;
  study_type: string;
  content: string;
  image_url: string | null;
  created_at: string;
  bookmarked: boolean;
  category: string | null;
}

const DEFAULT_CATEGORIES = ["Mathematics", "Science", "History", "Languages", "Programming", "Literature", "Physics", "Chemistry", "Biology"];

// Restore last session from sessionStorage
const restoreSession = () => {
  try {
    const raw = sessionStorage.getItem("achara-study-session");
    if (raw) return JSON.parse(raw);
  } catch { /* Best-effort cleanup; no recovery action is required. */ }
  return null;
};

const StudyPage = () => {
  const saved = restoreSession();
  const [selectedType, setSelectedType] = useState<StudyType | null>(saved?.selectedType || null);
  const [inputMode, setInputMode] = useState<InputMode>("voice");
  const [topic, setTopic] = useState(saved?.topic || "");
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedContent, setGeneratedContent] = useState<string | null>(saved?.generatedContent || null);
  const [generatedImage, setGeneratedImage] = useState<string | null>(saved?.generatedImage || null);
  const [language, setLanguage] = useState("en");
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [showHistory, setShowHistory] = useState(false);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [generationStep, setGenerationStep] = useState(0);
  const [progress, setProgress] = useState(0);
  const [notesFiles, setNotesFiles] = useState<File[]>([]);
  const [fileStatuses, setFileStatuses] = useState<NoteFileStatus[]>([]);
  const [detectedLanguage, setDetectedLanguage] = useState<string | null>(saved?.detectedLanguage || null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const stepTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const { toast } = useToast();
  const { user } = useAuth();


  // Load settings
  useEffect(() => {
    const savedLang = localStorage.getItem("achara-language");
    const savedVoice = localStorage.getItem("achara-voice");
    if (savedLang) setLanguage(savedLang);
    if (savedVoice !== null) setVoiceEnabled(savedVoice === "true");

    // Check for voice command params
    const raw = sessionStorage.getItem("achara-voice-params");
    if (raw) {
      sessionStorage.removeItem("achara-voice-params");
      try {
        const params = JSON.parse(raw);
        if (params.topic) setTopic(params.topic);
        if (params.type) setSelectedType(params.type as StudyType);
      } catch { /* Best-effort cleanup; no recovery action is required. */ }
    }
  }, []);

  useEffect(() => {
    const syncFromStorage = () => {
      const savedLang = localStorage.getItem("achara-language");
      const savedVoice = localStorage.getItem("achara-voice");
      if (savedLang) setLanguage(savedLang);
      if (savedVoice !== null) setVoiceEnabled(savedVoice === "true");
    };
    const onPrefs = () => syncFromStorage();
    const onStorage = (e: StorageEvent) => {
      if (e.key === "achara-language" || e.key === "achara-voice") syncFromStorage();
    };
    window.addEventListener("achara:preferences", onPrefs as EventListener);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener("achara:preferences", onPrefs as EventListener);
      window.removeEventListener("storage", onStorage);
    };
  }, []);


  const speakIfEnabled = async (text: string) => {
    if (!voiceEnabled || !shouldSpeak()) return;
    try { await speakEducational(text, getLanguageLocale(language)); } catch { /* Best-effort cleanup; no recovery action is required. */ }
  };

  // Keep the success chime distinct from TTS: never let both play at once.
  const announceReady = (text: string, content?:string) => {
    stopSpeaking();
    if(soundEffectsEnabled())playSound("notesReady");
    if(shouldSpeak()&&content)window.setTimeout(()=>{if(shouldSpeak())void speakLongText(content,getLanguageLocale(language)).catch(e=>toast({title:"Speech failed",description:String(e),variant:"destructive"}));},650);
  };

  const phrases = SPEECH[language] || SPEECH.en;
  const typeName = (t: StudyType) => (TYPE_NAMES[language] || TYPE_NAMES.en)[t] || t;

  const handleVoiceInput = async (text: string) => {
    setTopic(text);
    await speakIfEnabled(phrases.got(text));
  };

  const loadHistory = async () => {
    setLoadingHistory(true);
    const { data, error } = await supabase
      .from("study_history")
      .select("*")
      .eq("user_id", user?.id)
      .order("created_at", { ascending: false })
      .limit(50);
    if (!error) setHistory((data as HistoryItem[]) || []);
    setLoadingHistory(false);
  };

  const openHistory = () => {
    setShowHistory(true);
    loadHistory();
  };

  const viewHistoryItem = (item: HistoryItem) => {
    setGeneratedContent(item.content);
    setGeneratedImage(item.image_url);
    setSelectedType(item.study_type as StudyType);
    setTopic(item.topic);
    setShowHistory(false);
  };

  const deleteHistoryItem = async (id: string) => {
    await supabase.from("study_history").delete().eq("id", id).eq("user_id", user?.id);
    setHistory(history.filter((h) => h.id !== id));
  };

  const toggleBookmark = async (id: string) => {
    const item = history.find((h) => h.id === id);
    if (!item) return;
    const newVal = !item.bookmarked;
    await supabase.from("study_history").update({ bookmarked: newVal }).eq("id", id).eq("user_id", user?.id);
    setHistory(history.map((h) => h.id === id ? { ...h, bookmarked: newVal } : h));
  };


  const exportAsText = (item: HistoryItem) => {
    const text = `${item.topic}\nType: ${item.study_type}\nDate: ${format(new Date(item.created_at), "MMMM d, yyyy 'at' h:mm a")}\n\n${item.content}`;
    const blob = new Blob([text], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${item.topic.replace(/[^a-z0-9]/gi, "_").slice(0, 40)}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    toast({ title: "Exported as text!" });
  };

  const escapeHtml = (s: string) =>
    s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  const exportAsPdf = (item: HistoryItem) => {
    const win = window.open("", "_blank");
    if (!win) { toast({ title: "Popup blocked", variant: "destructive" }); return; }
    const dateStr = format(new Date(item.created_at), "MMMM d, yyyy 'at' h:mm a");
    const safeTopic = escapeHtml(item.topic);
    const safeType = escapeHtml(item.study_type.charAt(0).toUpperCase() + item.study_type.slice(1));
    const htmlContent = escapeHtml(item.content).replace(/\n/g, "<br>");
    win.document.write(`<!DOCTYPE html><html><head><title>${safeTopic}</title><style>
      body{font-family:Georgia,serif;max-width:700px;margin:40px auto;padding:0 20px;color:#1a1a1a;line-height:1.7}
      h1{font-size:24px;margin-bottom:4px}
      .meta{color:#666;font-size:13px;margin-bottom:24px;border-bottom:1px solid #e5e5e5;padding-bottom:12px}
      .content{font-size:15px;white-space:pre-wrap}
    </style></head><body>
      <h1>${safeTopic}</h1>
      <div class="meta">${safeType} · ${dateStr}</div>
      <div class="content">${htmlContent}</div>
    </body></html>`);
    win.document.close();
    setTimeout(() => { win.print(); }, 300);
    toast({ title: "Print dialog opened!" });
  };

  const shareItem = async (item: HistoryItem) => {
    const text = `${item.topic}\n\n${item.content.slice(0, 1000)}`;
    if (navigator.share) {
      try { await navigator.share({ title: item.topic, text }); } catch { /* Best-effort cleanup; no recovery action is required. */ }
    } else {
      await navigator.clipboard.writeText(text);
      toast({ title: "Copied to clipboard for sharing!" });
    }
  };

  // Broadcast generation state to Navigation
  useEffect(() => {
    window.dispatchEvent(new CustomEvent("achara:generating", { detail: { generating: isGenerating } }));
    if (isGenerating) {
      const handleBeforeUnload = (e: BeforeUnloadEvent) => { e.preventDefault(); };
      window.addEventListener("beforeunload", handleBeforeUnload);
      return () => window.removeEventListener("beforeunload", handleBeforeUnload);
    }
  }, [isGenerating]);

  // Smooth eased progress while generating (creeps toward 90%, completes on finish)
  useEffect(() => {
    if (isGenerating) {
      setProgress(4);
      setGenerationStep(0);
      stepTimerRef.current = setInterval(() => {
        setProgress((prev) => {
          const next = prev + Math.max(0.4, (90 - prev) * 0.06);
          return Math.min(next, 90);
        });
      }, 220);
    } else {
      if (stepTimerRef.current) clearInterval(stepTimerRef.current);
    }
    return () => { if (stepTimerRef.current) clearInterval(stepTimerRef.current); };
  }, [isGenerating]);

  // Step label follows actual progress
  useEffect(() => {
    const steps = selectedType === "summarizer" ? SUMMARY_STEPS : GENERATION_STEPS;
    const idx = Math.min(steps.length - 1, Math.floor((progress / 100) * steps.length));
    setGenerationStep(idx);
  }, [progress, selectedType]);

  const isSummarizer = selectedType === "summarizer";
  const [draggingFiles,setDraggingFiles]=useState(false);


  const addFiles = (files: FileList | null) => {
    if (!files || isGenerating) return;

    const incoming=Array.from(files).filter(file=>
      file.size>0&&file.size<=20*1024*1024&&
      (
        file.type.startsWith("image/")||
        /\.(pdf|xls|xlsx|csv|ppt|pptx|txt|md)$/i.test(file.name)
      )
    );

    if(incoming.length!==files.length){
      toast({
        title:"Unsupported or oversized files skipped",
        description:"Choose supported files up to 20 MB each.",
        variant:"destructive"
      });
    }

    setNotesFiles((prev) => {
      const unique=new Map(
        [...prev,...incoming].map(file=>[
          file.name+"-"+file.size+"-"+file.lastModified,
          file
        ])
      );

      const next=Array.from(unique.values()).slice(0,10);
      setFileStatuses(next.map((file) => ({ key: getFileKey(file), status: "pending" })));
      return next;
    });
    setErrorMessage(null);
  };

  const removeFile = (index: number) => {
    setNotesFiles((prev) => {
      const next = prev.filter((_, i) => i !== index);
      setFileStatuses(next.map((file) => ({ key: getFileKey(file), status: "pending" })));
      return next;
    });
  };

  const getFileKey = (file: File) => `${file.name}-${file.size}-${file.lastModified}`;

  const updateFileStatus = (file: File, status: FileStatus, message?: string) => {
    const key = getFileKey(file);
    setFileStatuses((current) => current.map((item) => item.key === key ? { ...item, status, message } : item));
  };

  const handleSummarize = async () => {
    if (notesFiles.length === 0) {
      toast({ title: "No notes attached", description: "Add a photo, PDF, Excel, or PowerPoint file first.", variant: "destructive" });
      return;
    }

    setIsGenerating(true);
    setGeneratedContent(null);
    setGeneratedImage(null);
    setDetectedLanguage(null);
    setErrorMessage(null);
    sessionStorage.removeItem("achara-study-session");
    const label = notesFiles.length === 1 ? notesFiles[0].name : `${notesFiles.length} files`;
    playSound("generationStart");

    try {
      const prepared: PreparedFile[] = [];
      setFileStatuses(notesFiles.map((file) => ({ key: getFileKey(file), status: "pending" })));
      for (const [index, file] of notesFiles.entries()) {
        updateFileStatus(file, "processing");
        try {
          prepared.push(await prepareFileForSummary(file));
          updateFileStatus(file, "ready");
          setProgress(Math.max(12, Math.round(((index + 1) / notesFiles.length) * 42)));
        } catch (fileError) {
          const message = fileError instanceof Error ? fileError.message : "This file could not be read.";
          updateFileStatus(file, "error", message);
          throw new Error(`${file.name}: ${message}`);
        }
      }
      setProgress((p) => Math.max(p, 56));

      const { data, error } = await supabase.functions.invoke("summarize-notes", {
        body: { files: prepared, language, preferredDepth: localStorage.getItem("achara-answer-style") || "balanced" },
      });

      if (error) {
        let msg = error.message || "Could not summarize your notes";
        if (error instanceof FunctionsHttpError) {
          try {
            const body = await error.context.json();
            if (body?.error) msg = body.error;
          } catch { /* Best-effort cleanup; no recovery action is required. */ }
        }
        throw new Error(msg);
      }
      if (data?.error) throw new Error(data.error);
      if (!data?.content) throw new Error("Empty response — no summary was generated. Please try again.");

    setProgress(100);
      setGeneratedContent(data.content);
      setDetectedLanguage(typeof data.detectedLanguage === "string" ? data.detectedLanguage : "English");

      const topicLabel = topic.trim() || label;
      sessionStorage.setItem("achara-study-session", JSON.stringify({
        topic: topicLabel,
        selectedType: "summarizer",
        generatedContent: data.content,
        generatedImage: null,
        detectedLanguage: typeof data.detectedLanguage === "string" ? data.detectedLanguage : "English",
      }));

      await supabase.from("study_history").insert({
        topic: topicLabel,
        study_type: "summarizer",
        content: data.content,
        image_url: null,
        language,
        user_id: user?.id,
      });

      toast({ title: "Summary ready!", description: "Your notes have been summarized." });
      announceReady(phrases.ready(typeName("summarizer")),data.content);
    } catch (error) {
      const msg = error instanceof Error ? error.message : "Could not summarize your notes. Please try again.";
      console.error("[Study] Summarize failed:", msg, error);
      setErrorMessage(msg);
      toast({ title: "Summarize Failed", description: msg, variant: "destructive" });
    } finally {
      setIsGenerating(false);
    }
  };

  const handleGenerate = async () => {
    if (selectedType === "summarizer") {
      await handleSummarize();
      return;
    }
    if (!topic || !selectedType) {
      toast({ title: "Missing Information", description: "Please enter a topic and select an output format.", variant: "destructive" });
      return;
    }
    if (selectedType === "diagram" && /^(?:hi|hello|hey|namaste|thanks|thank you|good morning|good evening|how are you)[!.?\s]*$/i.test(topic.trim())) {
      toast({ title: "Hello!", description: "Enter a subject to draw, such as 'Human heart' or 'DNA replication'." });
      setErrorMessage("Please enter a real diagram topic. For example: 'Draw a labeled neuron'.");
      return;
    }

    setIsGenerating(true);
    setGeneratedContent(null);
    setGeneratedImage(null);
    setErrorMessage(null);
    sessionStorage.removeItem("achara-study-session");
    playSound("generationStart");


    try {
      console.log("[Study] Starting generation:", { topic, studyType: selectedType, language });

      const heartSchematic=
        selectedType==="diagram"&&language==="en"&&
        /blood flow|circulation/i.test(topic)&&
        /^(?:(?:draw|generate|show)\s+(?:a\s+)?)?(?:human\s+)?heart(?:\s+(?:diagram|blood flow|circulation|with labels|with proper labelling))*[.!?]?$/i
          .test(topic.trim());

      const {data,error}=heartSchematic
        ? {
            data:{
              content:
                "## Human heart circulation\n\n"+
                "This is a simplified circulation schematic, not an anatomical cross-section.\n\n"+
                "Venae cavae → Right atrium → Tricuspid valve → Right ventricle → Pulmonary valve → Pulmonary artery → Lungs.\n\n"+
                "Pulmonary veins → Left atrium → Mitral valve → Left ventricle → Aortic valve → Aorta → Body.",
              imageUrl:"/diagrams/heart-blood-flow.svg",
              imageGenerationStatus:"generated"
            },
            error:null
          }
        :await supabase.functions.invoke(
          "generate-study-content",{
            body:{
              topic,studyType:selectedType,language,
              preferredDepth:localStorage.getItem(
                "achara-answer-style")||"balanced"
            }
          }
        );

      console.log("[Study] Response received:", { hasData: !!data, hasError: !!error, dataKeys: data ? Object.keys(data) : [] });

      if (error) {
        // Enhanced error handling with specific error messages
        let errorMsg = error.message || "Failed to generate content";
        if (errorMsg.includes("LOVABLE_API_KEY") || errorMsg.includes("LOVABLE_API_KEY")) {
          errorMsg = "Configuration error: AI service not properly configured. Please check the environment configuration.";
        } else if (errorMsg.includes("402") || errorMsg.includes("credit")) {
          errorMsg = "Usage limit reached or insufficient credits. Please add credits to continue.";
        } else if (errorMsg.includes("429") || errorMsg.includes("rate")) {
          errorMsg = "Rate limit exceeded. Please try again in a moment.";
        } else if (errorMsg.includes("google/gemini-3-pro-image-preview") || errorMsg.includes("image")) {
          errorMsg = "Image generation service temporarily unavailable. Content generated without images.";
        }
        throw new Error(errorMsg);
      }
      if (data?.error) throw new Error(data.error);
      if (!data?.content) throw new Error("Empty response — no content was generated. Please try again.");

      setProgress(94);
      setGeneratedContent(data.content);
      setProgress(100);
      if (data.imageUrl) {
        setGeneratedImage(data.imageUrl);
        console.log("[Study] Diagram image returned by image provider");
      } else if (data.imageGenerationStatus === "unavailable") {
        toast({ title: "Visual image unavailable", description: "The image service did not return an image. Your written and labelled diagram content is still available. Check Cloudflare Workers AI secrets and logs.", variant: "destructive" });
      }

      // Persist to sessionStorage so content survives navigation
      sessionStorage.setItem("achara-study-session", JSON.stringify({
        topic,
        selectedType,
        generatedContent: data.content,
        generatedImage: data.imageUrl || null,
      }));

      // Save to history
      await supabase.from("study_history").insert({
        topic,
        study_type: selectedType,
        content: data.content,
        image_url: data.imageUrl || null,
        language,
        user_id: user?.id,
      });

      toast({ title: "Content Generated!", description: `Your ${selectedType} is ready.` });
      announceReady(phrases.ready(typeName(selectedType)),data.content);
    } catch (error) {
      const msg = error instanceof Error ? error.message : "Could not generate content. Please try again.";
      console.error("[Study] Generation failed:", msg, error);
      setErrorMessage(msg);
      toast({
        title: "Generation Failed",
        description: msg,
        variant: "destructive",
      });
    } finally {
      setIsGenerating(false);
    }
  };

  const canGenerate = Boolean(selectedType && !isGenerating && (isSummarizer ? notesFiles.length > 0 : topic.trim()));
  const activeSteps = isSummarizer ? SUMMARY_STEPS : GENERATION_STEPS;

  // History search & filtering
  const [searchQuery, setSearchQuery] = useState("");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [showBookmarksOnly, setShowBookmarksOnly] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [showCategoryPicker, setShowCategoryPicker] = useState<string | null>(null);
  const [newCategoryName, setNewCategoryName] = useState("");

  // Derive unique categories from history
  const allCategories = useMemo(() => {
    const cats = new Set<string>(DEFAULT_CATEGORIES);
    history.forEach((item) => { if (item.category) cats.add(item.category); });
    return Array.from(cats).sort();
  }, [history]);

  const assignCategory = async (itemId: string, category: string | null) => {
    await supabase.from("study_history").update({ category }).eq("id", itemId).eq("user_id", user?.id);
    setHistory(history.map((h) => h.id === itemId ? { ...h, category } : h));
    setShowCategoryPicker(null);
    setNewCategoryName("");
  };

  const filteredHistory = useMemo(() => {
    let items = history;
    if (showBookmarksOnly) items = items.filter((i) => i.bookmarked);
    if (selectedCategory === "__uncategorized") items = items.filter((i) => !i.category);
    else if (selectedCategory) items = items.filter((i) => i.category === selectedCategory);
    if (!searchQuery.trim()) return items;
    const q = searchQuery.toLowerCase();
    return items.filter(
      (item) =>
        item.topic.toLowerCase().includes(q) ||
        item.study_type.toLowerCase().includes(q) ||
        (item.category && item.category.toLowerCase().includes(q))
    );
  }, [history, searchQuery, showBookmarksOnly, selectedCategory]);

  // Group history by date
  const groupedHistory = useMemo(() => {
    const groups: Record<string, HistoryItem[]> = {};
    filteredHistory.forEach((item) => {
      const dateKey = format(new Date(item.created_at), "MMMM d, yyyy");
      if (!groups[dateKey]) groups[dateKey] = [];
      groups[dateKey].push(item);
    });
    return groups;
  }, [filteredHistory]);

  // History view
  if (showHistory) {
    return (
      <AppLayout>
      <SEO title={`AI Study Generator — Notes, flashcards & mind maps | Āchāra`} description={`Generate notes, flashcards, mind maps, and diagrams from any topic with Āchāra's voice-first AI study assistant.`} path="/study" />
        <div className="min-h-screen px-6 pt-8 pb-28">
          <motion.header className="mb-6 flex items-center gap-3" initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }}>
            <motion.button onClick={() => setShowHistory(false)} className="p-2 rounded-xl glass-card" whileTap={{ scale: 0.95 }}>
              <ArrowLeft className="w-5 h-5 text-foreground" />
            </motion.button>
            <div className="flex-1">
              <h1 className="text-2xl font-serif font-semibold text-foreground">Study History</h1>
              <p className="text-muted-foreground text-sm">{history.length} saved materials</p>
            </div>
            <motion.button
              onClick={() => setShowBookmarksOnly(!showBookmarksOnly)}
              className={cn("p-2 rounded-xl glass-card transition-colors", showBookmarksOnly && "bg-primary/15")}
              whileTap={{ scale: 0.95 }}
              title="Show bookmarks only"
            >
              <Bookmark className={cn("w-5 h-5", showBookmarksOnly ? "fill-primary text-primary" : "text-muted-foreground")} />
            </motion.button>
          </motion.header>

          {/* Search bar */}
          <motion.div
            className="mb-6 relative"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
          >
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by topic or type..."
              className="w-full pl-11 pr-10 py-3 rounded-2xl glass-card bg-transparent text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 text-sm"
            />
            {searchQuery && (
              <button onClick={() => setSearchQuery("")} className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-lg hover:bg-muted transition-colors">
                <X className="w-4 h-4 text-muted-foreground" />
              </button>
            )}
          </motion.div>

          {/* Category filter chips */}
          <motion.div
            className="mb-6 flex gap-2 overflow-x-auto pb-2 scrollbar-none"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
          >
            <button
              onClick={() => setSelectedCategory(null)}
              className={cn(
                "shrink-0 px-3 py-1.5 rounded-full text-xs font-medium transition-colors",
                !selectedCategory ? "bg-primary text-primary-foreground" : "bg-muted/50 text-muted-foreground hover:bg-muted"
              )}
            >
              All
            </button>
            <button
              onClick={() => setSelectedCategory("__uncategorized")}
              className={cn(
                "shrink-0 px-3 py-1.5 rounded-full text-xs font-medium transition-colors",
                selectedCategory === "__uncategorized" ? "bg-primary text-primary-foreground" : "bg-muted/50 text-muted-foreground hover:bg-muted"
              )}
            >
              Uncategorized
            </button>
            {allCategories.filter(c => history.some(h => h.category === c)).map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(selectedCategory === cat ? null : cat)}
                className={cn(
                  "shrink-0 px-3 py-1.5 rounded-full text-xs font-medium transition-colors flex items-center gap-1",
                  selectedCategory === cat ? "bg-primary text-primary-foreground" : "bg-muted/50 text-muted-foreground hover:bg-muted"
                )}
              >
                <Tag className="w-3 h-3" />
                {cat}
              </button>
            ))}
          </motion.div>

          {loadingHistory ? (
            <div className="flex items-center justify-center py-16">
              <Loader2 className="w-6 h-6 animate-spin text-primary" />
            </div>
          ) : filteredHistory.length === 0 ? (
            <p className="text-center text-muted-foreground py-12">
              {searchQuery ? "No results found." : "No study materials saved yet."}
            </p>
          ) : (
            <div className="space-y-6">
              {Object.entries(groupedHistory).map(([dateLabel, items], gi) => (
                <motion.section
                  key={dateLabel}
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: gi * 0.06 }}
                >
                  <div className="flex items-center gap-2 mb-3">
                    <Calendar className="w-3.5 h-3.5 text-primary" />
                    <h3 className="text-xs font-medium text-muted-foreground uppercase tracking-wider">{dateLabel}</h3>
                  </div>

                  <div className="space-y-3">
                    {items.map((item, i) => {
                      const isExpanded = expandedId === item.id;
                      const time = format(new Date(item.created_at), "h:mm a");

                      return (
                        <motion.div
                          key={item.id}
                          initial={{ opacity: 0, x: -10 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: gi * 0.06 + i * 0.03 }}
                          className="glass-card rounded-2xl overflow-hidden border border-border/30"
                        >
                          {/* Card header - always visible */}
                          <button
                            onClick={() => setExpandedId(isExpanded ? null : item.id)}
                            className="w-full p-4 flex items-center gap-3 text-left hover:bg-muted/30 transition-colors"
                          >
                            <div className="relative w-10 h-10 rounded-xl lotus-gradient flex items-center justify-center shrink-0">
                              <FileText className="w-5 h-5 text-primary-foreground" />
                              {item.bookmarked && (
                                <Bookmark className="absolute -top-1 -right-1 w-3.5 h-3.5 fill-primary text-primary" />
                              )}
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="font-medium text-foreground truncate">{item.topic}</p>
                              <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                                <span className="text-xs px-2 py-0.5 rounded-full bg-primary/10 text-primary capitalize">{item.study_type}</span>
                                {item.category && (
                                  <span className="text-xs px-2 py-0.5 rounded-full bg-accent text-accent-foreground flex items-center gap-1">
                                    <Tag className="w-2.5 h-2.5" />
                                    {item.category}
                                  </span>
                                )}
                                <span className="flex items-center gap-1 text-xs text-muted-foreground">
                                  <Clock className="w-3 h-3" />
                                  {time}
                                </span>
                              </div>
                            </div>
                            <motion.div animate={{ rotate: isExpanded ? 90 : 0 }} transition={{ duration: 0.2 }}>
                              <ChevronRight className="w-4 h-4 text-muted-foreground" />
                            </motion.div>
                          </button>

                          {/* Expanded content */}
                          <AnimatePresence>
                            {isExpanded && (
                              <motion.div
                                initial={{ height: 0, opacity: 0 }}
                                animate={{ height: "auto", opacity: 1 }}
                                exit={{ height: 0, opacity: 0 }}
                                transition={{ duration: 0.25 }}
                                className="overflow-hidden"
                              >
                                <div className="px-4 pb-4 border-t border-border/20 pt-3">
                                  <div className="flex items-center gap-2 mb-3 text-xs text-muted-foreground">
                                    <Calendar className="w-3 h-3" />
                                    <span>{format(new Date(item.created_at), "EEEE, MMMM d, yyyy")}</span>
                                    <span>·</span>
                                    <Clock className="w-3 h-3" />
                                    <span>{time}</span>
                                  </div>

                                  {item.image_url && (
                                    <img src={item.image_url} alt={item.topic} className="w-full rounded-xl mb-3 border border-border/20" />
                                  )}

                                  <div className="text-sm text-foreground/80 max-h-40 overflow-y-auto whitespace-pre-wrap line-clamp-6">
                                    {item.content.slice(0, 500)}{item.content.length > 500 ? "..." : ""}
                                  </div>

                                  {/* Category picker */}
                                  <div className="mb-3">
                                    <div className="flex items-center gap-2 mb-2">
                                      <FolderOpen className="w-3.5 h-3.5 text-muted-foreground" />
                                      <span className="text-xs font-medium text-muted-foreground">Category</span>
                                    </div>
                                    {showCategoryPicker === item.id ? (
                                      <div className="flex flex-wrap gap-1.5">
                                        <button
                                          onClick={(e) => { e.stopPropagation(); assignCategory(item.id, null); }}
                                          className={cn("px-2.5 py-1 rounded-lg text-xs transition-colors", !item.category ? "bg-primary text-primary-foreground" : "bg-muted/50 text-muted-foreground hover:bg-muted")}
                                        >
                                          None
                                        </button>
                                        {allCategories.map((cat) => (
                                          <button
                                            key={cat}
                                            onClick={(e) => { e.stopPropagation(); assignCategory(item.id, cat); }}
                                            className={cn("px-2.5 py-1 rounded-lg text-xs transition-colors flex items-center gap-1", item.category === cat ? "bg-primary text-primary-foreground" : "bg-muted/50 text-muted-foreground hover:bg-muted")}
                                          >
                                            {item.category === cat && <Check className="w-3 h-3" />}
                                            {cat}
                                          </button>
                                        ))}
                                        <div className="flex items-center gap-1 w-full mt-1">
                                          <input
                                            value={newCategoryName}
                                            onChange={(e) => setNewCategoryName(e.target.value)}
                                            placeholder="New category..."
                                            className="flex-1 px-2.5 py-1 rounded-lg bg-muted/50 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary/30"
                                            onClick={(e) => e.stopPropagation()}
                                          />
                                          {newCategoryName.trim() && (
                                            <button
                                              onClick={(e) => { e.stopPropagation(); assignCategory(item.id, newCategoryName.trim()); }}
                                              className="px-2 py-1 rounded-lg bg-primary text-primary-foreground text-xs"
                                            >
                                              <Plus className="w-3 h-3" />
                                            </button>
                                          )}
                                        </div>
                                      </div>
                                    ) : (
                                      <button
                                        onClick={(e) => { e.stopPropagation(); setShowCategoryPicker(item.id); }}
                                        className="px-3 py-1.5 rounded-lg bg-muted/50 text-xs text-muted-foreground hover:bg-muted transition-colors flex items-center gap-1.5"
                                      >
                                        <Tag className="w-3 h-3" />
                                        {item.category || "Add category"}
                                      </button>
                                    )}
                                  </div>

                                  <div className="flex flex-wrap gap-2">
                                    <motion.button
                                      onClick={() => viewHistoryItem(item)}
                                      className="flex-1 py-2 rounded-xl lotus-gradient text-primary-foreground text-sm font-medium"
                                      whileTap={{ scale: 0.97 }}
                                    >
                                      View Full Content
                                    </motion.button>
                                    <motion.button
                                      onClick={(e) => { e.stopPropagation(); exportAsText(item); }}
                                      className="px-3 py-2 rounded-xl bg-muted/50 text-muted-foreground text-sm"
                                      whileTap={{ scale: 0.95 }}
                                      title="Export as text"
                                    >
                                      <Download className="w-4 h-4" />
                                    </motion.button>
                                    <motion.button
                                      onClick={(e) => { e.stopPropagation(); exportAsPdf(item); }}
                                      className="px-3 py-2 rounded-xl bg-muted/50 text-muted-foreground text-sm"
                                      whileTap={{ scale: 0.95 }}
                                      title="Export as PDF"
                                    >
                                      <FileText className="w-4 h-4" />
                                    </motion.button>
                                    <motion.button
                                      onClick={(e) => { e.stopPropagation(); shareItem(item); }}
                                      className="px-3 py-2 rounded-xl bg-muted/50 text-muted-foreground text-sm"
                                      whileTap={{ scale: 0.95 }}
                                      title="Share"
                                    >
                                      <Share2 className="w-4 h-4" />
                                    </motion.button>
                                    <motion.button
                                      onClick={(e) => { e.stopPropagation(); toggleBookmark(item.id); }}
                                      className={cn("px-3 py-2 rounded-xl text-sm transition-colors", item.bookmarked ? "bg-primary/15 text-primary" : "bg-muted/50 text-muted-foreground")}
                                      whileTap={{ scale: 0.95 }}
                                    >
                                      <Bookmark className={cn("w-4 h-4", item.bookmarked && "fill-primary")} />
                                    </motion.button>
                                    <motion.button
                                      onClick={() => deleteHistoryItem(item.id)}
                                      className="px-3 py-2 rounded-xl bg-destructive/10 text-destructive text-sm"
                                      whileTap={{ scale: 0.95 }}
                                    >
                                      <Trash2 className="w-4 h-4" />
                                    </motion.button>
                                  </div>
                                </div>
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </motion.div>
                      );
                    })}
                  </div>
                </motion.section>
              ))}
            </div>
          )}
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="min-h-screen px-6 pt-8">
        {/* Header */}
        <motion.header className="mb-6 flex items-center justify-between" initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }}>
          <div>
            <h1 className="text-3xl font-serif font-semibold text-foreground mb-2">AI Study Generator</h1>
            <p className="text-muted-foreground">Generate structured study materials with AI</p>
          </div>
          <motion.button onClick={openHistory} className="p-3 rounded-xl glass-card" whileTap={{ scale: 0.95 }} title="View history">
            <History className="w-5 h-5 text-muted-foreground" />
          </motion.button>
        </motion.header>

        {/* Study Type Selection */}
        <motion.section className="mb-8" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.1 }}>
          <h3 className="text-sm font-medium text-muted-foreground mb-4 uppercase tracking-wider">Output Format</h3>
          <div className="grid grid-cols-2 gap-3">
            {(["notes", "flashcards", "mindmap", "flowchart", "diagram", "summarizer"] as StudyType[]).map((type, index) => (
              <motion.div
                key={type}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 + index * 0.05 }}
                onClick={() => { if (!isGenerating) setSelectedType(type); }}
                className={cn("cursor-pointer transition-all", selectedType === type && "ring-2 ring-primary ring-offset-2 ring-offset-background rounded-2xl")}
              >
                <StudyCard type={type} />
              </motion.div>
            ))}
          </div>
        </motion.section>

        {/* Input Section */}
        {isSummarizer ? (
          <motion.section className="mb-8" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
            <h3 className="text-sm font-medium text-muted-foreground mb-4 uppercase tracking-wider">Your Notes</h3>
            
<div className={cn(
  "glass-card rounded-2xl p-6",
  draggingFiles&&"ring-2 ring-primary bg-primary/5"
)}
onDragOver={e=>{
  e.preventDefault();
  if(!isGenerating)setDraggingFiles(true);
}}
onDragLeave={()=>setDraggingFiles(false)}
onDrop={e=>{
  e.preventDefault();
  setDraggingFiles(false);
  if(!isGenerating)addFiles(e.dataTransfer.files);
}}>

              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept={SUMMARIZER_ACCEPT}
                className="hidden"
                onChange={(e) => { addFiles(e.target.files); e.target.value = ""; }}
              />
              <button
                onClick={() => fileInputRef.current?.click()}
                className="w-full border-2 border-dashed border-border rounded-2xl py-8 flex flex-col items-center gap-2 hover:border-primary/50 transition-colors"
              >
                <div className="w-14 h-14 rounded-full lotus-gradient flex items-center justify-center">
                  <Upload className="w-6 h-6 text-primary-foreground" />
                </div>
                <p className="text-sm font-medium text-foreground mt-1">{draggingFiles?"Drop your files here":"Add your notes"}</p>
                <p className="text-xs text-muted-foreground text-center px-6">
                  Drag files here or browse: photos, PDF, Excel, PowerPoint and text — up to 10 files, 20MB each
                </p>
              </button>

              {notesFiles.length > 0 && (
                 <div className="mt-4 space-y-2">
                  {notesFiles.map((file, i) => (
                    <div key={`${file.name}-${i}`} className="flex items-center gap-3 rounded-xl bg-muted/40 px-3 py-2">
                      <Paperclip className="w-4 h-4 text-muted-foreground shrink-0" />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm text-foreground truncate">{file.name}</p>
                         <p className="text-xs text-muted-foreground">
                           {(file.size / 1024 / 1024).toFixed(2)} MB · {fileStatuses[i]?.status === "processing" ? "Reading file..." : fileStatuses[i]?.status === "ready" ? "Ready" : fileStatuses[i]?.status === "error" ? fileStatuses[i]?.message : "Waiting"}
                         </p>
                      </div>
                       {fileStatuses[i]?.status === "processing" ? <Loader2 className="w-4 h-4 text-primary animate-spin shrink-0" /> : fileStatuses[i]?.status === "ready" ? <CheckCircle2 className="w-4 h-4 text-secondary shrink-0" /> : fileStatuses[i]?.status === "error" ? <CircleAlert className="w-4 h-4 text-destructive shrink-0" /> : null}
                       <button onClick={() => removeFile(i)} disabled={isGenerating} className="p-1 rounded-lg hover:bg-muted disabled:opacity-40" title="Remove">
                         <X className="w-4 h-4 text-muted-foreground" />
                       </button>
                    </div>
                  ))}
                   <p className="text-xs text-muted-foreground flex items-center gap-1.5 pt-1"><Sparkles className="w-3.5 h-3.5 text-primary" />Language will be detected automatically from your notes.</p>
                </div>
              )}

              <input
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="Optional: name this topic (e.g. Chapter 4 — Photosynthesis)"
                className="mt-4 w-full bg-transparent border-b border-border pb-2 text-sm focus:outline-none focus:border-primary text-foreground placeholder:text-muted-foreground"
              />
            </div>
          </motion.section>
        ) : (
          <motion.section className="mb-8" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
            <h3 className="text-sm font-medium text-muted-foreground mb-4 uppercase tracking-wider">Topic Input</h3>
            <div className="flex items-center gap-2 mb-4">
              {([
                { mode: "voice" as InputMode, icon: Sparkles, label: "Voice" },
                { mode: "text" as InputMode, icon: Keyboard, label: "Type" },
                { mode: "camera" as InputMode, icon: Camera, label: "Camera" },
              ]).map(({ mode, icon: Icon, label }) => (
                <button
                  key={mode}
                  onClick={() => setInputMode(mode)}
                  className={cn(
                    "flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all",
                    inputMode === mode ? "lotus-gradient text-primary-foreground" : "glass-card text-muted-foreground hover:text-foreground"
                  )}
                >
                  <Icon className="w-4 h-4" />
                  {label}
                </button>
              ))}
            </div>

            <div className="glass-card rounded-2xl p-6">
              {inputMode === "voice" && (
                <div className="flex flex-col items-center py-4">
                  <VoiceButton size="md" onTranscript={handleVoiceInput} language={language} />
                  {topic && (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mt-4 text-center">
                      <p className="text-sm text-muted-foreground">Topic:</p>
                      <p className="text-foreground font-medium">"{topic}"</p>
                    </motion.div>
                  )}
                </div>
              )}
              {inputMode === "text" && (
                <textarea
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  placeholder="Enter your study topic..."
                  className="w-full h-32 bg-transparent resize-none focus:outline-none text-foreground placeholder:text-muted-foreground"
                />
              )}
              {inputMode === "camera" && (
                <div className="flex flex-col items-center py-8">
                  <Link to="/camera-solver" className="block">
                    <motion.div className="w-20 h-20 rounded-full lotus-gradient flex items-center justify-center" whileTap={{ scale: 0.95 }}>
                      <Camera className="w-8 h-8 text-primary-foreground" />
                    </motion.div>
                  </Link>
                  <p className="mt-4 text-sm text-muted-foreground">Snap & solve any question</p>
                </div>
              )}
            </div>
          </motion.section>
        )}


        {/* Generate Button */}
        <motion.button
          onClick={handleGenerate}
          disabled={!canGenerate}
          className={cn(
            "w-full py-4 rounded-2xl font-medium text-lg transition-all flex items-center justify-center gap-3",
            canGenerate ? "lotus-gradient text-primary-foreground shadow-glow" : "bg-muted text-muted-foreground cursor-not-allowed"
          )}
          whileTap={{ scale: canGenerate ? 0.98 : 1 }}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
        >
          {isGenerating ? (
            <><Loader2 className="w-5 h-5 animate-spin" />Generating...</>
          ) : (
            <><Sparkles className="w-5 h-5" />{isSummarizer ? "Summarize Notes" : `Generate ${selectedType ? selectedType.charAt(0).toUpperCase() + selectedType.slice(1) : "Content"}`}</>
          )}
        </motion.button>

        {/* Progress indicator */}
        <AnimatePresence>
          {isGenerating && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="mt-4"
            >
              <div className="glass-card rounded-2xl p-5">
                <div className="flex items-center gap-3 mb-3">
                  {/* Lotus pulse loader */}
                  <div className="relative w-9 h-9 flex items-center justify-center">
                    <motion.span
                      className="absolute inset-0 rounded-full bg-primary/25"
                      animate={{ scale: [1, 1.5], opacity: [0.5, 0] }}
                      transition={{ duration: 1.6, repeat: Infinity, ease: "easeOut" }}
                    />
                    <motion.span
                      className="absolute inset-0 rounded-full bg-primary/20"
                      animate={{ scale: [1, 1.5], opacity: [0.4, 0] }}
                      transition={{ duration: 1.6, repeat: Infinity, ease: "easeOut", delay: 0.6 }}
                    />
                    <motion.div
                      className="w-7 h-7 rounded-full lotus-gradient flex items-center justify-center"
                      animate={{ scale: [1, 1.12, 1] }}
                      transition={{ duration: 1.6, repeat: Infinity, ease: "easeInOut" }}
                    >
                      <Sparkles className="w-3.5 h-3.5 text-primary-foreground" />
                    </motion.div>
                  </div>
                  <div className="flex-1">
                     <p className="text-sm font-medium text-foreground">{activeSteps[generationStep]}</p>
                    <p className="text-xs text-muted-foreground">Please don't navigate away</p>
                  </div>
                  <span className="text-xs font-medium text-primary tabular-nums">{Math.round(progress)}%</span>
                </div>
                <div className="w-full bg-muted rounded-full h-1.5 overflow-hidden">
                  <motion.div
                    className="h-full lotus-gradient rounded-full"
                    animate={{ width: `${progress}%` }}
                    transition={{ duration: 0.3, ease: "easeOut" }}
                  />
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Error card with retry */}
        <AnimatePresence>
          {errorMessage && !isGenerating && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="mt-4"
            >
              <div className="glass-card rounded-2xl p-5 border border-destructive/30 bg-destructive/5">
                <div className="flex items-start gap-3">
                  <AlertTriangle className="w-5 h-5 text-destructive shrink-0 mt-0.5" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-destructive">Generation Failed</p>
                    <p className="text-xs text-muted-foreground mt-1 break-words">{errorMessage}</p>
                    <p className="text-xs text-muted-foreground mt-1">{format(new Date(), "h:mm a")}</p>
                  </div>
                </div>
                <motion.button
                  onClick={() => { setErrorMessage(null); handleGenerate(); }}
                  className="mt-3 w-full py-2.5 rounded-xl bg-primary text-primary-foreground font-medium text-sm flex items-center justify-center gap-2"
                  whileTap={{ scale: 0.98 }}
                >
                  <RefreshCw className="w-4 h-4" />
                  Retry Generation
                </motion.button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {generatedContent && selectedType === "summarizer" && detectedLanguage && (
            <p className="mt-6 text-sm text-muted-foreground" role="status">
              Detected language: <span className="font-medium text-foreground">{detectedLanguage}</span>
            </p>
          )}
          {generatedContent && <GeneratedContent content={generatedContent} type={selectedType || "notes"} imageUrl={generatedImage} />}
        </AnimatePresence>
      </div>
    </AppLayout>
  );
};

export default StudyPage;
