import { motion } from "framer-motion";
import { FileText, CreditCard, GitBranch, Workflow, Image, ScanText } from "lucide-react";
import { cn } from "@/lib/utils";

type StudyType = "notes" | "flashcards" | "mindmap" | "flowchart" | "diagram" | "summarizer";

interface StudyCardProps {
  type: StudyType;
  onClick?: () => void;
  disabled?: boolean;
}


const typeConfig = {
  notes: {
    icon: FileText,
    title: "Notes",
    description: "Structured notes with headings & bullet points",
    gradient: "from-primary/20 to-primary/5",
  },
  flashcards: {
    icon: CreditCard,
    title: "Flashcards",
    description: "Question & answer format for quick review",
    gradient: "from-secondary/30 to-secondary/5",
  },
  mindmap: {
    icon: GitBranch,
    title: "Mind Map",
    description: "Hierarchical concept visualization",
    gradient: "from-accent/30 to-accent/5",
  },
  flowchart: {
    icon: Workflow,
    title: "Flowchart",
    description: "Step-by-step process diagrams",
    gradient: "from-sage/30 to-sage/5",
  },
  diagram: {
    icon: Image,
    title: "Diagram",
    description: "Labeled visual explanations",
    gradient: "from-lotus-pink/30 to-lotus-pink/5",
  },
  summarizer: {
    icon: ScanText,
    title: "AI Summarizer",
    description: "Upload your notes — photos, PDF, Excel or PPT",
    gradient: "from-secondary/30 to-primary/5",
  },
};


const StudyCard = ({ type, onClick, disabled }: StudyCardProps) => {
  const config = typeConfig[type];
  const Icon = config.icon;

  return (
    <motion.button
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "glass-card rounded-2xl p-5 text-left transition-all w-full",
        "hover:shadow-lotus hover:-translate-y-1",
        disabled && "opacity-50 cursor-not-allowed"
      )}
      whileTap={{ scale: 0.98 }}
    >
      <div className={cn(
        "w-12 h-12 rounded-xl flex items-center justify-center mb-4",
        "bg-gradient-to-br",
        config.gradient
      )}>
        <Icon className="w-6 h-6 text-foreground" />
      </div>
      <h3 className="font-semibold text-foreground mb-1">{config.title}</h3>
      <p className="text-sm text-muted-foreground">{config.description}</p>
    </motion.button>
  );
};

export default StudyCard;