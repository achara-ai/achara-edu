import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Pause, Play } from "lucide-react";
import { cn } from "@/lib/utils";
import { useFocusTimer } from "@/contexts/FocusTimerContext";
import TimerOverlay, { overlaySupported } from "@/lib/timerOverlay";

const SIZE = 60;
const POS_KEY = "achara-mini-timer-pos";

const clampPos = (x: number, y: number) => ({
  x: Math.min(Math.max(8, x), window.innerWidth - SIZE - 8),
  y: Math.min(Math.max(8, y), window.innerHeight - SIZE - 8),
});

const MiniFocusTimer = () => {
  const timer = useFocusTimer();
  const navigate = useNavigate();
  const location = useLocation();
  const lastTap = useRef(0);
  const drag = useRef<{ dx: number; dy: number; moved: boolean } | null>(null);
  const [pos, setPos] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(POS_KEY) || "null");
      if (saved && typeof saved.x === "number") return clampPos(saved.x, saved.y);
    } catch { /* ignore */ }
    return clampPos(window.innerWidth - SIZE - 16, window.innerHeight - SIZE - 112);
  });

  useEffect(() => {
    const onResize = () => setPos((p) => clampPos(p.x, p.y));
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  // Keep the Android floating timer (over other apps) in sync.
  const { state, isRunning, endsAt, timeLeft, toggleTimer } = timer;
  useEffect(() => {
    if (!overlaySupported()) return;
    if (state === "idle" || state === "complete") { TimerOverlay.stop().catch(() => {}); return; }
    TimerOverlay.update({
      endsAt: endsAt ?? 0,
      isRunning,
      label: state === "break" ? "Break" : "Focus",
      remainingMs: timeLeft * 1000,
    }).catch(() => {});
  }, [state, isRunning, endsAt]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!overlaySupported()) return;
    const handle = TimerOverlay.addListener("timerAction", ({ action }) => {
      if (action === "pause" || action === "resume") toggleTimer();
    });
    return () => { handle.then((h) => h.remove()); };
  }, [toggleTimer]);

  if (!timer.isHydrated || timer.state === "idle" || location.pathname === "/focus/timer") return null;

  const minutes = Math.floor(timer.timeLeft / 60).toString().padStart(2, "0");
  const seconds = (timer.timeLeft % 60).toString().padStart(2, "0");
  const total = (timer.state === "break" ? timer.config.breakDuration : timer.config.focusDuration) * 60;
  const progress = total > 0 ? 1 - timer.timeLeft / total : 1;
  const r = 27;
  const circ = 2 * Math.PI * r;

  const onPointerDown = (e: React.PointerEvent) => {
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    drag.current = { dx: e.clientX - pos.x, dy: e.clientY - pos.y, moved: false };
  };
  const onPointerMove = (e: React.PointerEvent) => {
    if (!drag.current) return;
    const next = clampPos(e.clientX - drag.current.dx, e.clientY - drag.current.dy);
    if (Math.abs(next.x - pos.x) + Math.abs(next.y - pos.y) > 3) drag.current.moved = true;
    if (drag.current.moved) setPos(next);
  };
  const onPointerUp = () => {
    const moved = drag.current?.moved;
    drag.current = null;
    if (moved) { localStorage.setItem(POS_KEY, JSON.stringify(pos)); return; }
    const now = Date.now();
    if (now - lastTap.current < 350) navigate("/focus/timer");
    lastTap.current = now;
  };

  const isBreak = timer.state === "break";
  const isLive = timer.isRunning && timer.state !== "complete";

  return (
    <div
      role="timer"
      aria-label={`Focus timer ${minutes}:${seconds}. Drag to move, double-tap to open`}
      title="Drag to move · double-tap to open"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      style={{ left: pos.x, top: pos.y, width: SIZE, height: SIZE, touchAction: "none" }}
      className={cn(
        "fixed z-40 cursor-grab select-none rounded-full bg-card/80 ring-1 ring-border backdrop-blur-md active:cursor-grabbing transition-shadow duration-500",
        isLive ? "mini-timer-running" : "shadow-lotus"
      )}
    >
      <svg className="absolute inset-0 -rotate-90" viewBox="0 0 60 60" aria-hidden>
        <circle cx="30" cy="30" r={r} fill="none" strokeWidth="2.5" className="stroke-muted" />
        <circle
          cx="30" cy="30" r={r} fill="none" strokeWidth="2.5" strokeLinecap="round"
          strokeDasharray={circ} strokeDashoffset={circ * (1 - progress)}
          className={cn("transition-[stroke-dashoffset] duration-500", isBreak ? "stroke-muted-foreground" : "stroke-primary")}
        />
      </svg>
      <div className="relative flex h-full flex-col items-center justify-center">
        <span className={cn("font-mono text-[11px] font-semibold tabular-nums leading-none", isBreak ? "text-muted-foreground" : "text-foreground")}>
          {timer.state === "complete" ? "Done" : `${minutes}:${seconds}`}
        </span>
        {timer.state !== "complete" && (
          <button
            type="button"
            onPointerDown={(e) => e.stopPropagation()}
            onPointerUp={(e) => e.stopPropagation()}
            onClick={timer.toggleTimer}
            aria-label={timer.isRunning ? "Pause timer" : "Resume timer"}
            className="mt-1 flex h-5 w-5 items-center justify-center rounded-full bg-primary text-primary-foreground transition-transform hover:scale-110"
          >
            {timer.isRunning ? <Pause className="h-2.5 w-2.5" fill="currentColor" /> : <Play className="h-2.5 w-2.5 translate-x-px" fill="currentColor" />}
          </button>
        )}
      </div>
    </div>
  );
};

export default MiniFocusTimer;
