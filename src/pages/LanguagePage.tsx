import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import AppLayout from "@/components/layout/AppLayout";
import { Check, Globe } from "lucide-react";
import { cn } from "@/lib/utils";
import { shouldSpeak } from "@/lib/speechPreferences";
import { speak, stopSpeaking } from "@/components/voice/VoiceButton";
import { useToast } from "@/hooks/use-toast";
import SEO from "@/components/SEO";

import { INDIAN_LANGUAGES as languages, getLanguageLocale } from "@/lib/indianLanguages";

const LanguagePage = () => {
  const [selectedLang, setSelectedLang] = useState("en");
  const { toast } = useToast();

  // Load saved language on mount
  useEffect(() => {
    const saved = localStorage.getItem("achara-language");
    if (saved && languages.find(l => l.code === saved)) {
      setSelectedLang(saved);
    }
  }, []);

  const handleLanguageChange = async (langCode: string) => {
    const lang = languages.find(l => l.code === langCode);
    if (!lang) return;

    stopSpeaking();
    setSelectedLang(langCode);
    document.documentElement.lang = langCode==='hinglish'?'hi':langCode;
    localStorage.setItem("achara-language", langCode);
    window.dispatchEvent(new CustomEvent("achara:preferences", { detail: { language: langCode } }));

    toast({
      title: "Language Changed",
      description: `App language set to ${lang.name}`,
    });

    // Speak greeting only in automatic mode.
    if (!shouldSpeak()) return;
    try {
      await speak(lang.greeting, getLanguageLocale(langCode));
    } catch (e) {
      toast({ title: "Voice unavailable", description: `The selected ${lang.name} voice is not available with the current speech provider. Text generation remains available.`, variant: "destructive" });
    }
  };

  return (
    <AppLayout>
      <SEO title={`Language — Choose your study language | Āchāra`} description={`Pick your preferred language in Āchāra: ${languages.length} language options, with provider-dependent speech support.`} path="/settings/language" />
      <div className="min-h-screen px-6 pt-8 pb-8">
        <motion.header
          className="mb-8"
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <div className="flex items-center gap-3 mb-2">
            <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center">
              <Globe className="w-6 h-6 text-primary" />
            </div>
            <div>
              <h1 className="text-3xl font-serif font-semibold text-foreground">
                Language
              </h1>
              <p className="text-muted-foreground">
                Choose from {languages.length} language options for notes, assistant answers and speech
              </p>
            </div>
          </div>
        </motion.header>

        <motion.div 
          className="space-y-3"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.1 }}
        >
          {languages.map((lang, index) => (
            <motion.button
              key={lang.code}
              onClick={() => handleLanguageChange(lang.code)}
              className={cn(
                "w-full glass-card rounded-2xl p-4 flex items-center gap-4 text-left transition-all",
                selectedLang === lang.code 
                  ? "ring-2 ring-primary bg-primary/5" 
                  : "hover:shadow-lotus"
              )}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.05 }}
              whileTap={{ scale: 0.98 }}
            >
              <div className={cn(
                "w-12 h-12 rounded-xl flex items-center justify-center text-xl font-medium",
                selectedLang === lang.code 
                  ? "bg-primary text-primary-foreground" 
                  : "bg-muted text-foreground"
              )}>
                {lang.code === "te" ? <span lang="te" style={{ fontFamily: "Noto Sans Telugu, Nirmala UI, sans-serif" }}>తె</span> : lang.native.charAt(0)}
              </div>
              <div className="flex-1">
                <h3 lang={lang.code === "hinglish" ? "hi" : lang.code} className="font-medium text-foreground text-lg" style={lang.code === "te" ? { fontFamily: "Noto Sans Telugu, Nirmala UI, sans-serif" } : undefined}>{lang.code === "te" ? "తెలుగు" : lang.native}</h3>
                <p className="text-sm text-muted-foreground">{lang.name}</p>
              </div>
              {selectedLang === lang.code && (
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  className="w-8 h-8 rounded-full bg-primary flex items-center justify-center"
                >
                  <Check className="w-5 h-5 text-primary-foreground" />
                </motion.div>
              )}
            </motion.button>
          ))}
        </motion.div>

        <motion.div
          className="mt-8 glass-card rounded-2xl p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3 }}
        >
          <p className="text-sm text-muted-foreground text-center">
            💡 Speech recognition and spoken voices depend on provider coverage. The app never guarantees a voice that is not available.
          </p>
        </motion.div>
      </div>
    </AppLayout>
  );
};

export default LanguagePage;
