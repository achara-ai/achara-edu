import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Globe, Check } from "lucide-react";
import { cn } from "@/lib/utils";

const languages = [
  { code: "en", name: "English", native: "English" },
  { code: "hi", name: "Hindi", native: "हिन्दी" },
  { code: "kn", name: "Kannada", native: "ಕನ್ನಡ" },
  { code: "ta", name: "Tamil", native: "தமிழ்" },
  { code: "te", name: "Telugu", native: "తెలుగు" },
];

interface LanguageSelectorProps {
  value?: string;
  onChange?: (code: string) => void;
  compact?: boolean;
}

const LanguageSelector = ({ 
  value = "en", 
  onChange,
  compact = false 
}: LanguageSelectorProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const selectedLang = languages.find(l => l.code === value) || languages[0];

  return (
    <div className="relative">
      <motion.button
        onClick={() => setIsOpen(!isOpen)}
        className={cn(
          "flex items-center gap-2 glass-card px-4 py-2 rounded-xl transition-all",
          "hover:shadow-lotus"
        )}
        whileTap={{ scale: 0.98 }}
      >
        <Globe className="w-4 h-4 text-primary" />
        {!compact && (
          <span className="text-sm font-medium">{selectedLang.native}</span>
        )}
      </motion.button>

      <AnimatePresence>
        {isOpen && (
          <>
            <motion.div
              className="fixed inset-0 z-40"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsOpen(false)}
            />
            <motion.div
              className="absolute right-0 mt-2 w-48 glass-card rounded-2xl overflow-hidden z-50 shadow-medium"
              initial={{ opacity: 0, y: -10, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.95 }}
              transition={{ duration: 0.2 }}
            >
              {languages.map((lang, index) => (
                <motion.button
                  key={lang.code}
                  onClick={() => {
                    onChange?.(lang.code);
                    setIsOpen(false);
                  }}
                  className={cn(
                    "w-full flex items-center justify-between px-4 py-3 transition-colors",
                    "hover:bg-muted/50",
                    value === lang.code && "bg-primary/10"
                  )}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.05 }}
                >
                  <div className="flex flex-col items-start">
                    <span className="text-sm font-medium">{lang.native}</span>
                    <span className="text-xs text-muted-foreground">{lang.name}</span>
                  </div>
                  {value === lang.code && (
                    <Check className="w-4 h-4 text-primary" />
                  )}
                </motion.button>
              ))}
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
};

export default LanguageSelector;