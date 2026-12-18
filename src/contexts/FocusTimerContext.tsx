import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from "react";
import TimerOverlay, {overlaySupported} from "@/lib/timerOverlay";
import { useAuth } from "@/contexts/AuthContext";

export type FocusTimerState = "idle" | "focus" | "break" | "complete";

export interface FocusTimerConfig {
  focusDuration: number;
  breakDuration: number;
  cycles: number;
  presetName: string;
}

interface FocusTimerSnapshot {
  config: FocusTimerConfig;
  state: FocusTimerState;
  timeLeft: number;
  currentCycle: number;
  isRunning: boolean;
  endsAt: number | null;
  completionId: number;
}

interface FocusTimerContextValue extends FocusTimerSnapshot {
  isHydrated: boolean;
  configureTimer: (config: FocusTimerConfig) => void;
  toggleTimer: () => void;
  startFreshSession: (config: FocusTimerConfig) => void;
  pauseTimer: () => void;
  resumeTimer: () => void;
  resetTimer: () => void;
}

const DEFAULT_CONFIG: FocusTimerConfig = {
  focusDuration: 25,
  breakDuration: 5,
  cycles: 4,
  presetName: "Pomodoro",
};

const STORAGE_PREFIX = "achara-focus-timer:";
const FocusTimerContext = createContext<FocusTimerContextValue | null>(null);

const getTimerKey = (userId: string | undefined) => `${STORAGE_PREFIX}${userId ?? "guest"}`;

const getInitialSnapshot = (): FocusTimerSnapshot => ({
  config: DEFAULT_CONFIG,
  state: "idle",
  timeLeft: DEFAULT_CONFIG.focusDuration * 60,
  currentCycle: 1,
  isRunning: false,
  endsAt: null,
  completionId: 0,
});

const sameConfig = (a: FocusTimerConfig, b: FocusTimerConfig) =>
  a.focusDuration === b.focusDuration &&
  a.breakDuration === b.breakDuration &&
  a.cycles === b.cycles &&
  a.presetName === b.presetName;

const FocusTimerProvider = ({ children }: { children: ReactNode }) => {
  const { user } = useAuth();
  const [snapshot, setSnapshot] = useState<FocusTimerSnapshot>(getInitialSnapshot);
  const [hydratedKey, setHydratedKey] = useState<string | null>(null);
  const storageKey = getTimerKey(user?.id);

  useEffect(() => {
    let restored = getInitialSnapshot();

    try {
      const saved = window.localStorage.getItem(storageKey);
      if (saved) {
        const parsed = JSON.parse(saved) as Partial<FocusTimerSnapshot>;
        if (
          parsed.config &&
          typeof parsed.config.focusDuration === "number" &&
          typeof parsed.config.breakDuration === "number" &&
          typeof parsed.config.cycles === "number" &&
          typeof parsed.config.presetName === "string"
        ) {
          restored = {
            ...restored,
            ...parsed,
            config: parsed.config,
            state: parsed.state ?? "idle",
            timeLeft: typeof parsed.timeLeft === "number" ? parsed.timeLeft : restored.timeLeft,
            currentCycle: typeof parsed.currentCycle === "number" ? parsed.currentCycle : 1,
            isRunning: parsed.isRunning === true,
            endsAt: typeof parsed.endsAt === "number" ? parsed.endsAt : null,
            completionId: typeof parsed.completionId === "number" ? parsed.completionId : 0,
          };
        }
      }
    } catch {
      // A malformed saved timer should never prevent the app from opening.
    }

    setSnapshot(restored);
    setHydratedKey(storageKey);
  }, [storageKey]);

  useEffect(() => {
    if (hydratedKey !== storageKey) return;
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(snapshot));
    } catch {
      // Timer functionality continues even when browser storage is unavailable.
    }
  }, [hydratedKey, snapshot, storageKey]);

  useEffect(()=>{
    if(!overlaySupported()||localStorage.getItem('achara-android-overlay-timer')!=='true')return;
    const update=async()=>{try{const {granted}=await TimerOverlay.checkPermission();if(!granted)return;
      await TimerOverlay.update({endsAt:snapshot.endsAt||0,isRunning:snapshot.isRunning,label:snapshot.config.presetName,remainingMs:snapshot.timeLeft*1000});
    }catch(error){console.warn('Native timer overlay update failed',error);}};
    void update();
  },[snapshot.endsAt,snapshot.isRunning,snapshot.config.presetName]);
  useEffect(()=>{if(!overlaySupported())return;let handle:{remove:()=>Promise<void>}|undefined;
    void TimerOverlay.addListener('timerAction',({action})=>{
      if(action==='pause')setSnapshot(v=>({...v,isRunning:false,endsAt:null}));
      if(action==='resume')setSnapshot(v=>({...v,isRunning:true,endsAt:Date.now()+v.timeLeft*1000}));
    }).then(h=>{handle=h;});return()=>{void handle?.remove();};
  },[]);

  const syncTimer = useCallback(() => {
    setSnapshot((current) => {
      if (!current.isRunning || !current.endsAt) return current;

      const now = Date.now();
      if (now < current.endsAt) {
        const nextTimeLeft = Math.max(0, Math.ceil((current.endsAt - now) / 1000));
        return nextTimeLeft === current.timeLeft ? current : { ...current, timeLeft: nextTimeLeft };
      }

      let nextState = current.state;
      let nextCycle = current.currentCycle;
      let nextEndsAt = current.endsAt;
      let nextTimeLeft = 0;
      let completed = false;
      let guard = 0;

      while (nextEndsAt && nextEndsAt <= now && guard < current.config.cycles * 2 + 1) {
        guard += 1;
        if (nextState === "focus") {
          if (nextCycle >= current.config.cycles) {
            nextState = "complete";
            nextEndsAt = null;
            completed = true;
            break;
          }
          nextState = "break";
          nextTimeLeft = current.config.breakDuration * 60;
          nextEndsAt += current.config.breakDuration * 60 * 1000;
        } else if (nextState === "break") {
          nextState = "focus";
          nextCycle += 1;
          nextTimeLeft = current.config.focusDuration * 60;
          nextEndsAt += current.config.focusDuration * 60 * 1000;
        } else {
          break;
        }
      }

      if (nextState === "complete") {
        return {
          ...current,
          state: nextState,
          timeLeft: 0,
          isRunning: false,
          endsAt: null,
          completionId: current.completionId + 1,
        };
      }

      if (nextEndsAt && nextEndsAt > now) {
        nextTimeLeft = Math.max(1, Math.ceil((nextEndsAt - now) / 1000));
      }

      return {
        ...current,
        state: nextState,
        currentCycle: nextCycle,
        timeLeft: nextTimeLeft,
        endsAt: nextEndsAt,
        isRunning: !completed,
      };
    });
  }, []);

  useEffect(() => {
    if (!snapshot.isRunning) return;
    syncTimer();
    const interval = window.setInterval(syncTimer, 250);
    return () => window.clearInterval(interval);
  }, [snapshot.isRunning, syncTimer]);

  const configureTimer = useCallback((config: FocusTimerConfig) => {
    setSnapshot((current) => {
      if (sameConfig(current.config, config)) return current;
      return {
        ...current,
        config,
        state: "idle",
        timeLeft: config.focusDuration * 60,
        currentCycle: 1,
        isRunning: false,
        endsAt: null,
      };
    });
  }, []);

  const toggleTimer = useCallback(() => {
    try {if(JSON.parse(localStorage.getItem("achara-stopwatch:"+user?.id)||"null")?.start!=null){return;}}catch{}
    setSnapshot((current) => {
      if (current.state === "complete") return current;
      if (current.isRunning) {
        return { ...current, isRunning: false, endsAt: null };
      }

      return {
        ...current,
        state: current.state === "idle" ? "focus" : current.state,
        isRunning: true,
        endsAt: Date.now() + current.timeLeft * 1000,
      };
    });
  }, [user?.id]);

  const startFreshSession = useCallback((config: FocusTimerConfig) => {
    setSnapshot(current => ({...current,config,state:'focus',timeLeft:config.focusDuration*60,
      currentCycle:1,isRunning:true,endsAt:Date.now()+config.focusDuration*60000}));
  },[]);
  const pauseTimer = useCallback(() => setSnapshot(current => current.isRunning ?
    {...current,isRunning:false,endsAt:null,timeLeft:Math.max(0,Math.ceil(((current.endsAt||Date.now())-Date.now())/1000))} : current),[]);
  const resumeTimer = useCallback(() => setSnapshot(current => current.isRunning||current.state==='complete' ? current :
    {...current,state:current.state==='idle'?'focus':current.state,isRunning:true,endsAt:Date.now()+current.timeLeft*1000}),[]);

  const resetTimer = useCallback(() => {
    setSnapshot((current) => ({
      ...current,
      state: "idle",
      timeLeft: current.config.focusDuration * 60,
      currentCycle: 1,
      isRunning: false,
      endsAt: null,
    }));
  }, []);

  const value = useMemo(
    () => ({ ...snapshot, isHydrated: hydratedKey === storageKey, configureTimer, toggleTimer, resetTimer, startFreshSession, pauseTimer, resumeTimer }),
    [configureTimer, hydratedKey, resetTimer, snapshot, storageKey, toggleTimer, startFreshSession, pauseTimer, resumeTimer]
  );

  return <FocusTimerContext.Provider value={value}>{children}</FocusTimerContext.Provider>;
};

export const useFocusTimer = () => {
  const context = useContext(FocusTimerContext);
  if (!context) throw new Error("useFocusTimer must be used inside FocusTimerProvider");
  return context;
};

export default FocusTimerProvider;