import katex from "katex";
import "katex/dist/katex.min.css";
import type { ReactNode } from "react";
import {normalizeMath} from "@/lib/normalizeMath";

// Render only trusted KaTeX output; ordinary text remains escaped by React.
function Formula({ source, display = false }: { source: string; display?: boolean }) {
  try {
    const html = katex.renderToString(source.trim(), {
      displayMode: display, throwOnError: true, trust: false,
      maxExpand: 500, maxSize: 20,
    });
    return <span className={display ? "block max-w-full overflow-x-auto py-1" : "inline-block max-w-full overflow-x-auto align-middle"} dangerouslySetInnerHTML={{ __html: html }} />;
  } catch {
    return <span className="break-words">{source}</span>;
  }
}

function inline(text: string): ReactNode[] {
  return text.split(/(\*\*[^*\n]+\*\*|`[^`\n]+`|\\\([^\n]*?\\\)|\$(?!\$)[^$\n]+\$)/g).map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) return <strong key={i}>{inline(part.slice(2, -2))}</strong>;
    if (part.startsWith("`") && part.endsWith("`") && part.length > 2) return <code key={i} className="rounded bg-background/50 px-1">{part.slice(1, -1)}</code>;
    if (part.startsWith("\\(") && part.endsWith("\\)")) return <Formula key={i} source={part.slice(2, -2)} />;
    if (part.startsWith("$") && part.endsWith("$") && part.length > 2) return <Formula key={i} source={part.slice(1, -1)} />;
    return <span key={i}>{part}</span>;
  });
}

export default function CopilotMessageText({ text }: { text: string }) {
  const blocks = normalizeMath(text).replace(/\r\n/g, "\n").split(/(```[\s\S]*?```|\$\$[\s\S]+?\$\$|\\\[[\s\S]+?\\\])/g);
  return <div className="space-y-1 break-words min-w-0">
    {blocks.map((block, i) => {
      if (!block.trim()) return null;
      if (block.startsWith("```") && block.endsWith("```")) {
        const code = block.slice(3, -3).replace(/^[\w+-]*\n/, "");
        return <pre key={i} className="max-w-full overflow-x-auto rounded-md bg-background/50 p-2 text-xs whitespace-pre"><code>{code}</code></pre>;
      }
      if ((block.startsWith("$$") && block.endsWith("$$")) || (block.startsWith("\\[") && block.endsWith("\\]"))) {
        return <Formula key={i} source={block.slice(2, -2)} display />;
      }
      return <div key={i} className="space-y-1">{block.split("\n").map((raw, j) => {
        // Some model responses escape heading/list markers with a backslash.
        const line = raw.replace(/^(\s*)\\(?=#{1,6}\s|[*+-]\s)/, "$1");
        if (!line.trim()) return <div key={j} className="h-1" />;
        const heading = line.match(/^\s*#{1,6}\s+(.+)$/);
        if (heading) return <p key={j} className="pt-1 font-semibold text-base leading-snug">{inline(heading[1])}</p>;
        const bullet = line.match(/^\s*[-*+]\s+(.+)$/);
        const numbered = line.match(/^\s*(\p{Nd}+[.)])\s+(.+)$/u);
        if (bullet || numbered) return <div key={j} className="flex gap-2 pl-1"><span className="shrink-0">{numbered ? numbered[1] : "•"}</span><span className="min-w-0">{inline(numbered ? numbered[2] : bullet![1])}</span></div>;
        return <p key={j} className="leading-relaxed">{inline(line)}</p>;
      })}</div>;
    })}
  </div>;
}
