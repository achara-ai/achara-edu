import { useNavigate } from "react-router-dom";
import {resolveRegionalCommand} from "@/lib/regionalVoiceCommands";
import { useToast } from "@/hooks/use-toast";

interface VoiceCommandResult {
  action: "navigate" | "unknown";
  path?: string;
  params?: Record<string, string>;
  feedback: string;
}

const COMMAND_PATTERNS: Array<{
  patterns: RegExp[];
  action: (match: RegExpMatchArray) => VoiceCommandResult;
}> = [
  // Focus commands
  {
    patterns: [
      /\b(?:start|begin|open|launch)\s+(?:a\s+)?(?:focus|pomodoro|deep\s*work|timer)\b/i,
      /\bfocus\s+(?:mode|session|timer)\b/i,
      /\blet'?s?\s+focus\b/i,
    ],
    action: () => ({
      action: "navigate",
      path: "/focus",
      feedback: "Opening Focus Mode — let's get into deep work.",
    }),
  },
  // Focus history / analytics
  {
    patterns: [
      /\b(?:focus|session)\s+(?:history|analytics|insights|stats)\b/i,
      /\b(?:show|view|open)\s+(?:my\s+)?(?:focus\s+)?(?:analytics|insights|stats|history)\b/i,
    ],
    action: () => ({
      action: "navigate",
      path: "/focus/history",
      feedback: "Opening your Focus Insights dashboard.",
    }),
  },
  // Add task / routine
  {
    patterns: [
      /\b(?:add|create|new)\s+(?:a\s+)?(?:task|routine|todo|to-do)\s*(?:called|named|:)?\s*(.+)?/i,
      /\b(?:remind\s+me\s+to|remember\s+to)\s+(.+)/i,
    ],
    action: (match) => ({
      action: "navigate",
      path: "/routines",
      params: match[1]?.trim() ? { task: match[1].trim() } : undefined,
      feedback: match[1]?.trim()
        ? `Adding task: "${match[1].trim()}". Navigating to Routines.`
        : "Opening Routines — you can add your task there.",
    }),
  },
  // Just open routines
  {
    patterns: [
      /\b(?:open|show|go\s+to|view)\s+(?:my\s+)?(?:tasks|routines|to-?dos)\b/i,
    ],
    action: () => ({
      action: "navigate",
      path: "/routines",
      feedback: "Opening your Routines.",
    }),
  },
  // Generate study notes with topic
  {
    patterns: [
      /\b(?:generate|create|make)\s+(?:study\s+)?(?:notes|flashcards|mindmap|mind\s+map|flowchart|diagram)\s+(?:about|on|for|of)\s+(.+)/i,
      /\b(?:study|learn|explain|teach\s+me)\s+(?:about\s+)?(.+)/i,
      /\b(?:notes|flashcards)\s+(?:about|on|for)\s+(.+)/i,
    ],
    action: (match) => {
      const topic = match[1]?.trim() || "";
      // Detect study type from command
      const cmd = match[0].toLowerCase();
      let type = "notes";
      if (/flashcard/i.test(cmd)) type = "flashcards";
      else if (/mind\s*map/i.test(cmd)) type = "mindmap";
      else if (/flowchart/i.test(cmd)) type = "flowchart";
      else if (/diagram/i.test(cmd)) type = "diagram";

      return {
        action: "navigate",
        path: "/study/generate",
        params: { topic, type, preferredDepth: /\b(short|brief|concise)\b/i.test(cmd) ? "short" : /\b(detailed|elaborate|comprehensive)\b/i.test(cmd) ? "detailed" : "balanced" },
        feedback: topic
          ? `Generating ${type} about "${topic}". Taking you to Study.`
          : "Opening Study page to generate materials.",
      };
    },
  },
  // Just open study
  {
    patterns: [
      /\b(?:open|show|go\s+to)\s+(?:the\s+)?study\b/i,
    ],
    action: () => ({
      action: "navigate",
      path: "/study",
      feedback: "Opening Study page.",
    }),
  },
  // Camera Solver
  {
    patterns: [
      /\b(?:solve|scan|camera)\s+(?:a\s+)?(?:question|problem|equation)\b/i,
      /\b(?:open|launch|start)\s+(?:the\s+)?camera\s*solver\b/i,
      /\b(?:snap|photo|picture)\s+(?:and\s+)?solve\b/i,
    ],
    action: () => ({
      action: "navigate",
      path: "/camera-solver",
      feedback: "Opening Camera Solver — snap a question to solve it.",
    }),
  },
  // Settings
  {
    patterns: [
      /\b(?:open|show|go\s+to)\s+settings\b/i,
    ],
    action: () => ({
      action: "navigate",
      path: "/settings",
      feedback: "Opening Settings.",
    }),
  },
];

export function processVoiceCommand(text: string): VoiceCommandResult {
  const regional=resolveRegionalCommand(text);
  if(regional?.path)return {action:"navigate",path:regional.path,feedback:regional.feedback};
  if(regional)return {action:"unknown",feedback:"Use the AI Copilot for timer and music controls."};
  const normalized = text.trim();

  for (const { patterns, action } of COMMAND_PATTERNS) {
    for (const pattern of patterns) {
      const match = normalized.match(pattern);
      if (match) {
        return action(match);
      }
    }
  }

  return {
    action: "unknown",
    feedback: `I heard: "${normalized}". Try saying "start focus", "add task", or "generate notes about [topic]".`,
  };
}

export function useVoiceCommands() {
  const navigate = useNavigate();
  const { toast } = useToast();

  const handleVoiceCommand = (text: string) => {
    const result = processVoiceCommand(text);

    if (result.action === "navigate" && result.path) {
      toast({ title: "🎙️ Voice Command", description: result.feedback });

      // Pass params via sessionStorage so target page can read them
      if (result.params) {
        sessionStorage.setItem("achara-voice-params", JSON.stringify(result.params));
      }

      // Small delay so toast shows before navigation
      setTimeout(() => navigate(result.path!), 400);
    } else {
      toast({
        title: "🎙️ Voice Input",
        description: result.feedback,
      });
    }
  };

  return { handleVoiceCommand };
}
