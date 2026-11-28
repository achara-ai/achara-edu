
import { motion } from "framer-motion";
import { Copy, Volume2, Check, Download, Image, Square, Loader2, FileText, Pause, Play } from "lucide-react";
import { useState, useEffect, useId } from "react";
import { cn } from "@/lib/utils";
import { speakLongText, stopSpeaking, pauseSpeaking, resumeSpeaking, getSpeechPlaybackState, type SpeechPlaybackState } from "@/components/voice/VoiceButton";
import { useToast } from "@/hooks/use-toast";
import katex from "katex";
import "katex/dist/katex.min.css";

interface GeneratedContentProps {
  content: string;
  type: string;
  imageUrl?: string | null;
}

// Escape HTML to prevent XSS in non-math text segments
const escapeHtml = (s: string): string =>
  s.replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

// Render LaTeX math within a text string. Non-math text is HTML-escaped first.
const renderMathInText = (text: string): { html: string; hasMath: boolean } => {
  let hasMath = false;
  const placeholders: string[] = [];
  const PLACEHOLDER = (i: number) => `__ACHARA_MATH_${i}__`;

  // Extract display math first ($$...$$)
  let working = text.replace(/\$\$([\s\S]*?)\$\$/g, (_, math) => {
    hasMath = true;
    let rendered: string;
    try {
      rendered = katex.renderToString(math.trim(), { displayMode: true, throwOnError: false });
    } catch {
      rendered = escapeHtml(`$$${math}$$`);
    }
    placeholders.push(rendered);
    return PLACEHOLDER(placeholders.length - 1);
  });

  // Inline math: $...$
  working = working.replace(/(?<!\$)\$(?!\$)(.*?)\$(?!\$)/g, (_, math) => {
    hasMath = true;
    let rendered: string;
    try {
      rendered = katex.renderToString(math.trim(), { displayMode: false, throwOnError: false });
    } catch {
      rendered = escapeHtml(`$${math}$`);
    }
    placeholders.push(rendered);
    return PLACEHOLDER(placeholders.length - 1);
  });

  // Escape remaining text, then re-insert rendered math
  let escaped = escapeHtml(working);
  escaped = escaped.replace(/__ACHARA_MATH_(\d+)__/g, (_, i) => placeholders[Number(i)]);
  return { html: escaped, hasMath };
};

const MathText = ({ text, className }: { text: string; className?: string }) => {
  const { html, hasMath } = renderMathInText(text);
  if (!hasMath) {
    return <span className={className}>{text}</span>;
  }
  return <span className={className} dangerouslySetInnerHTML={{ __html: html }} />;
};

const escapeRegExp = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const getImportantKeywords = (content: string) => {
  const section = content.match(/##\s+Important Keywords([\s\S]*?)(?=\n##\s+|$)/i)?.[1] || "";
  return section
    .split("\n")
    .map((line) => line.replace(/^\s*[-*]\s*/, "").replace(/\*\*/g, "").split(/\s+[—–-]\s+/)[0].trim())
    .filter((keyword) => keyword.length > 1 && keyword.length < 80)
    .sort((a, b) => b.length - a.length);
};

const extractMermaidDiagram = (content: string): string | null => {
  const match = content.match(/```mermaid\s*([\s\S]*?)```/i);
  return match?.[1]?.trim() || null;
};

const MermaidDiagram = ({ chart }: { chart: string }) => {
  const reactId = useId();
  const [svg, setSvg] = useState("");
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;
    const renderId = `achara-mermaid-${reactId.replace(/[^a-zA-Z0-9_-]/g, "")}`;

    import("mermaid")
      .then(async ({ default: mermaid }) => {
        mermaid.initialize({
          startOnLoad: false,
          securityLevel: "strict",
          theme: "neutral",
          flowchart: { useMaxWidth: true },
        });
        return mermaid.render(renderId, chart);
      })
      .then(({ svg }) => {
        if (active) {
          setSvg(svg);
          setError(false);
        }
      })
      .catch((err) => {
        console.error("[Study] Mermaid rendering failed:", err);
        if (active) setError(true);
      });

    return () => {
      active = false;
    };
  }, [chart, reactId]);

  if (error) {
    return <p className="text-sm text-muted-foreground">The diagram could not be displayed. The written explanation is still available below.</p>;
  }

  if (!svg) {
    return <p className="text-sm text-muted-foreground">Rendering diagram...</p>;
  }

  return (
    <div
      className="w-full overflow-x-auto flex justify-center [&_svg]:max-w-full [&_svg]:h-auto"
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
};

const GeneratedContent = ({ content, type, imageUrl }: GeneratedContentProps) => {
  const [copied, setCopied] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isPreparing, setIsPreparing] = useState(false);
  const [playback, setPlayback] = useState<SpeechPlaybackState>("idle");
  const [showImage, setShowImage] = useState(true);
  const [isImageExpanded, setIsImageExpanded] = useState(false);
  const [language, setLanguage] = useState("en");
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const { toast } = useToast();
  const keywords = getImportantKeywords(content);
  const diagram = extractMermaidDiagram(content);

  useEffect(() => {
    const savedLang = localStorage.getItem("achara-language");
    const savedVoice = localStorage.getItem("achara-voice");
    if (savedLang) setLanguage(savedLang);
    if (savedVoice !== null) setVoiceEnabled(savedVoice === "true");
    const onPlayback = (event: Event) => {
      const state = (event as CustomEvent<{state: SpeechPlaybackState}>).detail.state;
      setPlayback(state);
      setIsPreparing(state === "preparing");
      setIsSpeaking(state === "playing" || state === "paused");
    };
    window.addEventListener("achara:speech-state", onPlayback);
    setPlayback(getSpeechPlaybackState());
    return () => { window.removeEventListener("achara:speech-state", onPlayback); stopSpeaking(); };
  }, []);

  const langCodes: Record<string, string> = {en:"en-IN",hi:"hi-IN",kn:"kn-IN",ta:"ta-IN",te:"te-IN",ml:"ml-IN",mr:"mr-IN",bn:"bn-IN",hinglish:"hi-IN"};

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
      toast({ title: "Copied to clipboard!" });
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast({ title: "Failed to copy", variant: "destructive" });
    }
  };

  const handleSpeak = async () => {
    if (playback !== "idle" || isPreparing) {
      stopSpeaking();
      setPlayback("idle");
      return;
    }
    if (!voiceEnabled) {
      toast({ title: "Voice is disabled", description: "Enable voice in Settings" });
      return;
    }
    const textToRead = content
      .replace(/```mermaid[\s\S]*?```/gi, " ")
      .replace(/\$\$[\s\S]*?\$\$/g, "equation")
      .replace(/\$[^$]*\$/g, "equation")
      .replace(/[#*_|>`]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
    if (!textToRead) { toast({ title: "No readable content" }); return; }
    try {
      await speakLongText(textToRead, langCodes[localStorage.getItem("achara-language") || language] || "en-IN");
    } catch (e) {
      toast({ title: "Could not read aloud", description: e instanceof Error ? e.message : "Check your ElevenLabs connection and credits", variant: "destructive" });
    }
  };

  const handlePauseResume = async () => {
    try { if (playback === "paused") await resumeSpeaking(); else pauseSpeaking(); }
    catch (e) { toast({ title: "Audio playback failed", description: e instanceof Error ? e.message : "Please try again", variant: "destructive" }); }
  };

  const handleDownloadImage = () => {
    if (!imageUrl) return;
    const link = document.createElement("a");
    link.href = imageUrl;
    link.download = `${type}-${Date.now()}.${imageUrl.endsWith(".svg")?"svg":"jpg"}`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast({ title: "Image downloaded!" });
  };

  const handleDownloadText = () => {
    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${type}-summary.txt`;
    link.click();
    URL.revokeObjectURL(url);
    toast({ title: "Summary downloaded", description: "Your plain text file includes the keywords." });
  };

  const handleDownloadPdf = () => {
    const printWindow = window.open("", "_blank");
    if (!printWindow) {
      toast({ title: "Popup blocked", description: "Allow popups to save the summary as a PDF.", variant: "destructive" });
      return;
    }
    const safeContent = content.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    printWindow.document.write(`<!doctype html><html><head><title>${type} summary</title><style>body{font-family:Arial,sans-serif;max-width:760px;margin:40px auto;padding:0 24px;color:#222;line-height:1.65;white-space:pre-wrap}h1{font-size:24px}strong{color:#a33b63}</style></head><body><h1>${type.charAt(0).toUpperCase() + type.slice(1)} summary</h1>${safeContent}</body></html>`);
    printWindow.document.close();
    printWindow.focus();
    window.setTimeout(() => printWindow.print(), 250);
    toast({ title: "PDF download ready", description: "Choose Save as PDF in the print dialog." });
  };

  const renderHighlightedText = (text: string) => {
    if (keywords.length === 0) return <MathText text={text} />;
    const pattern = new RegExp(`(${keywords.map(escapeRegExp).join("|")})`, "gi");
    return text.split(pattern).map((part, index) => {
      const isKeyword = keywords.some((keyword) => keyword.toLowerCase() === part.toLowerCase());
      return isKeyword
        ? <mark key={index} className="rounded bg-accent/60 px-1 text-accent-foreground"><MathText text={part} /></mark>
        : <MathText key={index} text={part} />;
    });
  };

  const renderContent = () => {
    const lines = content.replace(/```mermaid[\s\S]*?```/gi, "").split("\n");
    let inEasyExplanation = false;

    return lines.map((line, index) => {
      if (line.startsWith("# ")) {
        return <h1 key={index} className="text-2xl font-serif font-bold mt-6 mb-3 text-foreground"><MathText text={line.slice(2)} /></h1>;
      }
      if (line.startsWith("## ")) {
        inEasyExplanation = line.slice(3).trim().toLowerCase() === "easy explanation";
        return <h2 key={index} className="text-xl font-serif font-semibold mt-5 mb-2 text-foreground"><MathText text={line.slice(3)} /></h2>;
      }
      if (line.startsWith("### ")) {
        return <h3 key={index} className="text-lg font-semibold mt-4 mb-2 text-foreground"><MathText text={line.slice(4)} /></h3>;
      }

      if (line.startsWith("**Q:**")) {
        return <p key={index} className="font-semibold text-primary mt-4"><MathText text={line.replace(/\*\*/g, "")} /></p>;
      }
      if (line.startsWith("**A:**")) {
        return <p key={index} className="text-foreground ml-4 mb-2"><MathText text={line.replace(/\*\*/g, "")} /></p>;
      }

      if (line.trim() === "↓") {
        return <div key={index} className="text-center text-2xl text-primary my-1">↓</div>;
      }

      if (line.includes("**")) {
        const parts = line.split(/\*\*(.*?)\*\*/g);
        return (
          <p key={index} className="text-foreground my-1">
            {parts.map((part, i) =>
              i % 2 === 1 ? <strong key={i} className="text-primary"><MathText text={part} /></strong> : <MathText key={i} text={part} />
            )}
          </p>
        );
      }

      if (line.startsWith("- ") || line.startsWith("• ")) {
        const indent = (line.match(/^\s*/)?.[0].length || 0) / 2;
        return (
          <li key={index} className={cn("text-foreground", indent > 0 && "ml-4")} style={{ marginLeft: `${indent * 16}px` }}>
            <MathText text={line.slice(2)} />
          </li>
        );
      }

      if (/^\d+\./.test(line.trim())) {
        return <li key={index} className="text-foreground list-decimal ml-6"><MathText text={line.replace(/^\d+\.\s*/, "")} /></li>;
      }

      if (line.trim() === "---") {
        return <hr key={index} className="my-4 border-border" />;
      }

      if (line.trim() === "") {
        return <div key={index} className="h-2" />;
      }

      return <p key={index} className="text-foreground my-1">{inEasyExplanation ? renderHighlightedText(line) : <MathText text={line} />}</p>;
    });
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -30 }}
      className="mt-8 mb-24"
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-medium text-muted-foreground uppercase tracking-wider">
          Generated {type.charAt(0).toUpperCase() + type.slice(1)}
        </h3>
        <div className="flex items-center gap-2">
          {imageUrl && (
            <motion.button
              onClick={() => setShowImage(!showImage)}
              className={cn("p-2 rounded-xl glass-card transition-all", showImage && "lotus-gradient")}
              whileTap={{ scale: 0.95 }}
              title="Toggle image view"
            >
              <Image className={cn("w-4 h-4", showImage ? "text-primary-foreground" : "text-muted-foreground")} />
            </motion.button>
          )}
          <motion.button
            onClick={() => void handleSpeak()}
            className={cn("flex items-center gap-1.5 px-3 py-2 rounded-xl glass-card transition-all", playback !== "idle" && "lotus-gradient")}
            whileTap={{ scale: 0.95 }}
            title={playback === "idle" ? "Listen to notes" : "Stop reading completely"}
          >
            {playback === "preparing" ? <Loader2 className="w-4 h-4 animate-spin" />
              : playback !== "idle" ? <Square className="w-4 h-4 fill-current" />
              : <Volume2 className="w-4 h-4" />}
            <span className="text-xs font-medium">{playback === "idle" ? "Listen" : "Stop"}</span>
          </motion.button>
          {(playback === "playing" || playback === "paused") && (
            <button type="button" onClick={() => void handlePauseResume()}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl glass-card text-xs font-medium"
              title={playback === "paused" ? "Resume from the same place" : "Pause reading"}>
              {playback === "paused" ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
              {playback === "paused" ? "Resume" : "Pause"}
            </button>
          )}

          <motion.button
            onClick={handleDownloadText}
            className="p-2 rounded-xl glass-card"
            whileTap={{ scale: 0.95 }}
            title="Download as text"
          >
            <FileText className="w-4 h-4 text-muted-foreground" />
          </motion.button>

          <motion.button
            onClick={handleDownloadPdf}
            className="p-2 rounded-xl glass-card"
            whileTap={{ scale: 0.95 }}
            title="Download as PDF"
          >
            <Download className="w-4 h-4 text-muted-foreground" />
          </motion.button>

          <motion.button
            onClick={handleCopy}
            className="p-2 rounded-xl glass-card"
            whileTap={{ scale: 0.95 }}
            title="Copy to clipboard"
          >
            {copied ? <Check className="w-4 h-4 text-secondary" /> : <Copy className="w-4 h-4 text-muted-foreground" />}
          </motion.button>
        </div>
      </div>

      {/* Generated Image - compact preview */}
      {imageUrl && showImage && (
        <motion.div
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          className="mb-6"
        >
          <div className="glass-card rounded-2xl p-3 sm:p-4 relative max-w-3xl mx-auto">
            <button
              type="button"
              onClick={() => setIsImageExpanded(true)}
              className="block w-full rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              aria-label="Expand generated image"
              title="Click to view full image"
            >
              <img
                src={imageUrl}
                alt={`Generated ${type} diagram`}
                loading="lazy"
                className="mx-auto block w-auto max-w-full max-h-[320px] sm:max-h-[380px] object-contain rounded-xl"
              />
            </button>

            <motion.button
              type="button"
              onClick={handleDownloadImage}
              className="absolute top-5 right-5 p-2 rounded-xl glass-card bg-background/90 shadow-sm"
              whileTap={{ scale: 0.95 }}
              title="Download image"
              aria-label="Download generated image"
            >
              <Download className="w-4 h-4 text-foreground" />
            </motion.button>
          </div>
          <p className="text-xs text-muted-foreground text-center mt-2">
            {imageUrl?.startsWith("/diagrams/")
      ?"Local educational schematic"
      :"AI scientific illustration — verify anatomical details"}
      {" · Click image to expand"}
          </p>
        </motion.div>
      )}

      {/* Full-screen image viewer */}
      {imageUrl && isImageExpanded && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 p-3 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label={`Expanded ${type} image`}
          onClick={() => setIsImageExpanded(false)}
        >
          <button
            type="button"
            onClick={() => setIsImageExpanded(false)}
            className="absolute top-4 right-4 z-[101] rounded-full bg-white/15 px-4 py-2 text-sm font-medium text-white hover:bg-white/25"
            aria-label="Close expanded image"
          >
            Close
          </button>
          <img
            src={imageUrl}
            alt={`Full-size generated ${type} diagram`}
            className="max-h-[88vh] max-w-[95vw] object-contain rounded-lg"
            onClick={(event) => event.stopPropagation()}
          />
        </div>
      )}

      {/* Generated Mermaid Visualization */}
      {diagram && type !== "diagram" && (
        <motion.div
          className="glass-card rounded-2xl p-4 mb-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
        >
          <h4 className="text-sm font-semibold text-foreground mb-3">Visual Explanation</h4>
          <MermaidDiagram chart={diagram} />
        </motion.div>
      )}


      {type==="diagram"&&!imageUrl&&
        <div role="status" className="glass-card rounded-xl p-4 mb-4">
          <strong>Scientific image unavailable</strong>
          <p className="text-sm mt-2">
            The written structure labels are available below.
            No illustration was returned by the image service.
            Please try again later.
          </p>
        </div>}

      {/* Text Content */}
      <motion.div
        className="glass-card rounded-2xl p-6 prose prose-sm max-w-none"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.2 }}
      >
        <ul className="list-none p-0 m-0 space-y-0">
          {renderContent()}
        </ul>
      </motion.div>
    </motion.div>
  );
};

export default GeneratedContent;
