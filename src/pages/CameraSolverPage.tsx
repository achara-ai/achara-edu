import katex from "katex";
import "katex/dist/katex.min.css";
import type { ReactNode } from "react";
import { useState, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import AppLayout from "@/components/layout/AppLayout";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import {
  Camera,
  Upload,
  Loader2,
  RotateCcw,
  Edit3,
  BookOpen,
  Sparkles,
  AlertTriangle,
  CheckCircle2,
  ImageIcon,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/contexts/AuthContext";
import SEO from "@/components/SEO";

interface QuestionResult {
  questionText: string;
  subject: string;
  answer: string;
  explanation: string;
}

interface SolveResult {
  extractedText: string;
  subject: string;
  answer: string;
  explanation: string;
  unclear: boolean;
  questions?: QuestionResult[];
}

const CameraSolverPage = () => {
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const [imageMime, setImageMime] = useState<string>("image/jpeg");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<SolveResult | null>(null);
  const [editingText, setEditingText] = useState(false);
  const [editedText, setEditedText] = useState("");
  const [phase, setPhase] = useState<"capture" | "result">("capture");

  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();
  const { user } = useAuth();

  const processFile = useCallback((file: File) => {
    if (!file.type.startsWith("image/")) {
      toast({ title: "Invalid file", description: "Please upload an image file.", variant: "destructive" });
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      toast({ title: "File too large", description: "Please upload an image under 10MB.", variant: "destructive" });
      return;
    }

    setImageMime(file.type);
    const reader = new FileReader();
    reader.onload = (e) => {
      const dataUrl = e.target?.result as string;
      setImagePreview(dataUrl);
      // Extract base64 part
      const base64 = dataUrl.split(",")[1];
      setImageBase64(base64);
      setResult(null);
      setPhase("capture");
    };
    reader.readAsDataURL(file);
  }, [toast]);

  const handleCapture = () => cameraInputRef.current?.click();
  const handleUpload = () => fileInputRef.current?.click();

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) processFile(file);
    e.target.value = "";
  };

  const solveQuestion = async (manualText?: string) => {
    if (!imageBase64 && !manualText) return;
    setLoading(true);
    setPhase("result");

    try {
      const { data, error } = await supabase.functions.invoke("solve-question", {
        body: {
          imageBase64: manualText ? undefined : imageBase64,
          mimeType: imageMime,
          manualText: manualText || undefined,
          preferredDepth: localStorage.getItem("achara-answer-style") || "balanced",
          language: localStorage.getItem("achara-language") || "en",
        },
      });

      if (error) throw error;

      if (data.error) {
        toast({ title: "Error", description: data.error, variant: "destructive" });
        setPhase("capture");
        return;
      }

      setResult(data);
      if (data.unclear) {
        toast({
          title: "Text unclear",
          description: "Please upload a clearer image or edit the text manually.",
          variant: "destructive",
        });
      } else if (user?.id) {
        // Save solved question to study history
        try {
          const questions: QuestionResult[] = data.questions?.length
            ? data.questions
            : [{
                questionText: data.extractedText || manualText || "",
                subject: data.subject || "",
                answer: data.answer || "",
                explanation: data.explanation || "",
              }];
          const content = questions
            .map((q, i) => {
              const header = questions.length > 1 ? `### Question ${i + 1}\n` : "";
              return `${header}**Q:** ${q.questionText}\n\n**Answer:** ${q.answer}${q.explanation ? `\n\n**Explanation:** ${q.explanation}` : ""}`;
            })
            .join("\n\n---\n\n");
          const topic = (questions[0]?.questionText || data.extractedText || "Camera question")
            .split("\n")[0]
            .slice(0, 120);
          await supabase.from("study_history").insert({
            topic,
            study_type: "camera-solver",
            content,
            category: questions[0]?.subject || null,
            user_id: user.id,
          });
        } catch (saveErr) {
          console.error("Failed to save camera solution to history:", saveErr);
        }
      }
    } catch (err: unknown) {
      console.error("Solve error:", err);
      toast({
        title: "Something went wrong",
        description: err instanceof Error ? err.message : "Failed to process the question. Please try again.",
        variant: "destructive",
      });
      setPhase("capture");
    } finally {
      setLoading(false);
    }
  };

  const handleRetry = () => {
    setResult(null);
    setEditingText(false);
    setPhase("capture");
  };

  const handleEditAndSolve = () => {
    if (result?.extractedText) {
      setEditedText(result.extractedText);
      setEditingText(true);
    }
  };

  const handleSubmitEdited = () => {
    if (editedText.trim()) {
      setEditingText(false);
      solveQuestion(editedText.trim());
    }
  };

  const clearImage = () => {
    setImagePreview(null);
    setImageBase64(null);
    setResult(null);
    setEditingText(false);
    setPhase("capture");
  };

  return (
    <AppLayout>
      <SEO title={`Camera Solver — Snap a question, get answers | Āchāra`} description={`Take a photo of any homework question and let Āchāra's AI solve and explain it step by step.`} path="/camera-solver" />
      <div className="min-h-screen px-6 pt-8 pb-28">
        <motion.header
          className="mb-6"
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-xl lotus-gradient flex items-center justify-center">
              <Camera className="w-5 h-5 text-primary-foreground" />
            </div>
            <h1 className="text-2xl font-serif font-semibold text-foreground">
              Camera Solver
            </h1>
          </div>
          <p className="text-muted-foreground text-sm">
            Snap a photo of any question — handwritten or printed — and get instant answers with explanations.
          </p>
        </motion.header>

        {/* Hidden file inputs */}
        <input
          ref={cameraInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          className="hidden"
          onChange={handleFileChange}
        />
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={handleFileChange}
        />

        <AnimatePresence mode="wait">
          {/* Capture Phase */}
          {phase === "capture" && !loading && (
            <motion.div
              key="capture"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-6"
            >
              {/* Image Preview */}
              {imagePreview ? (
                <motion.div
                  className="relative rounded-2xl overflow-hidden border border-border/50 shadow-lg"
                  initial={{ scale: 0.95 }}
                  animate={{ scale: 1 }}
                >
                  <img
                    src={imagePreview}
                    alt="Captured question"
                    className="w-full max-h-72 object-contain bg-muted/30"
                  />
                  <button
                    onClick={clearImage}
                    className="absolute top-3 right-3 p-2 rounded-full bg-background/80 backdrop-blur-sm hover:bg-background transition-colors"
                  >
                    <X className="w-4 h-4 text-foreground" />
                  </button>
                </motion.div>
              ) : (
                <motion.div
                  className="glass-card rounded-2xl p-12 flex flex-col items-center gap-4 border-2 border-dashed border-border/50"
                  initial={{ scale: 0.95 }}
                  animate={{ scale: 1 }}
                >
                  <ImageIcon className="w-16 h-16 text-muted-foreground/70" aria-hidden="true" />
                  <p className="text-muted-foreground text-sm text-center">
                    Take a photo or upload an image of your question
                  </p>
                </motion.div>
              )}

              {/* Action Buttons */}
              <div className="grid grid-cols-2 gap-3">
                <Button
                  onClick={handleCapture}
                  variant="outline"
                  className="h-14 rounded-2xl gap-2 text-sm font-medium"
                >
                  <Camera className="w-5 h-5" />
                  Take Photo
                </Button>
                <Button
                  onClick={handleUpload}
                  variant="outline"
                  className="h-14 rounded-2xl gap-2 text-sm font-medium"
                >
                  <Upload className="w-5 h-5" />
                  Upload Image
                </Button>
              </div>

              {imagePreview && (
                <Button
                  onClick={() => solveQuestion()}
                  className="w-full h-14 rounded-2xl gap-2 lotus-gradient text-primary-foreground font-semibold text-base shadow-glow"
                >
                  <Sparkles className="w-5 h-5" />
                  Solve Question
                </Button>
              )}
            </motion.div>
          )}

          {/* Loading Phase */}
          {loading && (
            <motion.div
              key="loading"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="glass-card rounded-2xl p-10 flex flex-col items-center gap-5"
            >
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
              >
                <Loader2 className="w-12 h-12 text-primary" />
              </motion.div>
              <div className="text-center space-y-2">
                <h3 className="font-medium text-foreground">Analyzing your question...</h3>
                <p className="text-sm text-muted-foreground">
                  Reading text and generating solution
                </p>
              </div>
            </motion.div>
          )}

          {/* Result Phase */}
          {phase === "result" && !loading && result && (
            <motion.div
              key="result"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-4"
            >
              {/* Unclear Warning */}
              {result.unclear && (
                <motion.div
                  className="glass-card rounded-2xl p-4 border border-destructive/30 bg-destructive/5"
                  initial={{ scale: 0.95 }}
                  animate={{ scale: 1 }}
                >
                  <div className="flex items-center gap-3">
                    <AlertTriangle className="w-5 h-5 text-destructive shrink-0" />
                    <div>
                      <p className="font-medium text-destructive text-sm">
                        Could not read the image clearly
                      </p>
                      <p className="text-xs text-muted-foreground mt-1">
                        Please upload a clearer image or type the question manually below.
                      </p>
                    </div>
                  </div>
                </motion.div>
              )}

              {/* Extracted Text */}
              {(result.extractedText || result.unclear) && (
                <motion.div
                  className="glass-card rounded-2xl p-5 space-y-3"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.1 }}
                >
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-medium text-muted-foreground uppercase tracking-wider">
                      Extracted Text
                    </h3>
                    {result.subject && (
                      <Badge variant="secondary" className="text-xs">
                        {result.subject}
                      </Badge>
                    )}
                  </div>
                  {editingText ? (
                    <div className="space-y-3">
                      <Textarea
                        value={editedText}
                        onChange={(e) => setEditedText(e.target.value)}
                        rows={5}
                        className="rounded-xl resize-none"
                        placeholder="Type or edit the question..."
                      />
                      <Button
                        onClick={handleSubmitEdited}
                        className="w-full rounded-xl lotus-gradient text-primary-foreground"
                        disabled={!editedText.trim()}
                      >
                        <Sparkles className="w-4 h-4 mr-2" />
                        Solve Edited Question
                      </Button>
                    </div>
                  ) : (
                    <SolverFormattedText className="text-foreground text-sm whitespace-pre-wrap leading-relaxed" text={result.extractedText || "No text detected"} />
                  )}
                </motion.div>
              )}

              {/* Questions & Answers */}
              {result.questions && result.questions.length > 1 ? (
                result.questions.map((q, idx) => (
                  <motion.div
                    key={idx}
                    className="glass-card rounded-2xl p-5 space-y-3 border border-primary/20"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.2 + idx * 0.1 }}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-primary" />
                        <h3 className="text-sm font-medium text-muted-foreground uppercase tracking-wider">
                          Question {idx + 1}
                        </h3>
                      </div>
                      {q.subject && (
                        <Badge variant="secondary" className="text-xs">{q.subject}</Badge>
                      )}
                    </div>
                    <SolverFormattedText className="text-foreground text-sm italic whitespace-pre-wrap" text={q.questionText} />
                    <div className="border-t border-border/30 pt-3 space-y-2">
                      <SolverFormattedText className="text-foreground font-medium text-base whitespace-pre-wrap" text={q.answer} />
                      {q.explanation && (
                        <div className="mt-2">
                          <div className="flex items-center gap-2 mb-1">
                            <BookOpen className="w-3.5 h-3.5 text-primary" />
                            <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Explanation</span>
                          </div>
                          <SolverFormattedText className="text-foreground text-sm whitespace-pre-wrap leading-relaxed" text={q.explanation} />
                        </div>
                      )}
                    </div>
                  </motion.div>
                ))
              ) : (
                <>
                  {result.answer && (
                    <motion.div
                      className="glass-card rounded-2xl p-5 space-y-3 border border-primary/20"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.2 }}
                    >
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-primary" />
                        <h3 className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Answer</h3>
                      </div>
                      <SolverFormattedText className="text-foreground font-medium text-base whitespace-pre-wrap" text={result.answer} />
                    </motion.div>
                  )}
                  {result.explanation && (
                    <motion.div
                      className="glass-card rounded-2xl p-5 space-y-3"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.3 }}
                    >
                      <div className="flex items-center gap-2">
                        <BookOpen className="w-4 h-4 text-primary" />
                        <h3 className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Explanation</h3>
                      </div>
                      <SolverFormattedText className="text-foreground text-sm whitespace-pre-wrap leading-relaxed" text={result.explanation} />
                    </motion.div>
                  )}
                </>
              )}

              {/* Action Buttons */}
              <div className="grid grid-cols-2 gap-3 pt-2">
                <Button
                  onClick={handleRetry}
                  variant="outline"
                  className="h-12 rounded-2xl gap-2"
                >
                  <RotateCcw className="w-4 h-4" />
                  New Question
                </Button>
                <Button
                  onClick={handleEditAndSolve}
                  variant="outline"
                  className="h-12 rounded-2xl gap-2"
                  disabled={!result.extractedText && !result.unclear}
                >
                  <Edit3 className="w-4 h-4" />
                  Edit & Re-solve
                </Button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </AppLayout>
  );
};


function solverFormatParts(text: string): ReactNode[] {
  const tokens = text.split(
    /(\$\$[\s\S]+?\$\$|\\\[[\s\S]+?\\\]|\\\([\s\S]+?\\\)|\$[^$\n]+?\$|\*\*[^*\n]+?\*\*)/g
  );

  return tokens.map((part, index) => {
    if (!part) return null;

    if (
      part.startsWith("**") &&
      part.endsWith("**")
    ) {
      return (
        <strong key={index}>
          {solverFormatParts(part.slice(2, -2))}
        </strong>
      );
    }

    const display =
      part.startsWith("$$") ||
      part.startsWith("\\[");

    const inline =
      part.startsWith("$") ||
      part.startsWith("\\(");

    if (display || inline) {
      const width =
        display || part.startsWith("\\(") ? 2 : 1;

      const formula = part.slice(width, -width);

      try {
        const html = katex.renderToString(formula, {
          displayMode: display,
          throwOnError: true,
          trust: false,
          maxExpand: 500,
          maxSize: 20,
        });

        return (
          <span
            key={index}
            className={
              display
                ? "block max-w-full overflow-x-auto py-2"
                : "inline"
            }
            dangerouslySetInnerHTML={{ __html: html }}
          />
        );
      } catch {
        return <span key={index}>{part}</span>;
      }
    }

    return <span key={index}>{part}</span>;
  });
}

function SolverFormattedText({
  text,
  className = "",
}: {
  text?: string;
  className?: string;
}) {
  return (
    <div className={`${className} break-words`}>
      {solverFormatParts(text || "")}
    </div>
  );
}

export default CameraSolverPage;
