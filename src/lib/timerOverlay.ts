import { Capacitor, registerPlugin, type PluginListenerHandle } from "@capacitor/core";

interface TimerOverlayPlugin {
  checkPermission(): Promise<{ granted: boolean }>;
  requestPermission(): Promise<void>;
  update(options: { endsAt: number; isRunning: boolean; label: string; remainingMs: number }): Promise<void>;
  stop(): Promise<void>;
  addListener(event: "timerAction", cb: (data: { action: string }) => void): Promise<PluginListenerHandle>;
}

const TimerOverlay = registerPlugin<TimerOverlayPlugin>("TimerOverlay");

export const overlaySupported = () => Capacitor.isNativePlatform() && Capacitor.getPlatform() === "android";

export default TimerOverlay;
