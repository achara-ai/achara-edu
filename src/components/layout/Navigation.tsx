import { useState, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { Home, ListTodo, Brain, Focus, Menu } from "lucide-react";
import { cn } from "@/lib/utils";

const navItems = [
  { path: "/", icon: Home, label: "Home" },
  { path: "/routines", icon: ListTodo, label: "Routines" },
  { path: "/study", icon: Brain, label: "Study" },
  { path: "/focus", icon: Focus, label: "Focus" },
  { path: "/more", icon: Menu, label: "More" },
];

const Navigation = () => {
  const location = useLocation();
  const [isGenerating, setIsGenerating] = useState(false);

  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent).detail;
      setIsGenerating(!!detail?.generating);
    };
    window.addEventListener("achara:generating", handler);
    return () => window.removeEventListener("achara:generating", handler);
  }, []);

  return (
    <nav 
      className="fixed bottom-0 left-0 right-0 z-50 glass-card border-t border-border/30"
      style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}
    >
      <div className="container max-w-lg mx-auto px-4">
        <ul className="flex items-center justify-around py-2">
          {navItems.map((item) => {
            const isActive = location.pathname === item.path || (item.path !== "/" && location.pathname.startsWith(item.path + "/"));
            const Icon = item.icon;
            const disabled = isGenerating && !isActive;

            return (
              <li key={item.path}>
                <Link
                  to={disabled ? "#" : item.path}
                  onClick={(e) => { if (disabled) e.preventDefault(); }}
                  className={cn(
                    "flex flex-col items-center gap-1 px-4 py-2 rounded-xl transition-colors duration-200",
                    isActive
                      ? "text-primary"
                      : "text-muted-foreground hover:text-foreground",
                    disabled && "opacity-40 pointer-events-none"
                  )}
                  aria-disabled={disabled}
                >
                  <div
                    className={cn(
                      "p-2 rounded-xl transition-colors duration-200",
                      isActive && "lotus-gradient shadow-lotus"
                    )}
                  >
                    <Icon className={cn("w-5 h-5", isActive && "text-primary-foreground")} />
                  </div>
                  <span className="text-xs font-medium">
                    {item.label}
                  </span>
                  {isActive && (
                    <div className="w-1 h-1 rounded-full bg-primary" />
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </nav>
  );
};

export default Navigation;
