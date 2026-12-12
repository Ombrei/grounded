import { DistractionRule } from '@grounded/shared';

export interface DesktopConfigPayload {
  webAppUrl: string;
  alwaysOnTop: boolean;
  autoStart: boolean;
  hudCollapsed: boolean;
  cooldownMinutes: number;
  idleReturnMinutes: number;
  relaxMode: boolean;
  relaxStartedAt: string | null;
  relaxIntervalMinutes: number;
  autoDetectFullscreenGames: boolean;
  distractionRules: DistractionRule[];
}

export interface GroundedDesktopBridge {
  isDesktop: true;
  getConfig: () => Promise<DesktopConfigPayload>;
  updateConfig: (patch: Partial<DesktopConfigPayload>) => Promise<DesktopConfigPayload>;
  setRelaxMode: (enabled: boolean, intervalMinutes?: number) => Promise<DesktopConfigPayload>;
  setStudyShield: (active: boolean, allowYoutube: boolean) => Promise<void>;
  toggleHudCollapse: (collapsed?: boolean) => Promise<boolean>;
  toggleAlwaysOnTop: () => Promise<boolean>;
  openMainApp: (route?: string) => Promise<void>;
  closeCurrentPopup: () => Promise<void>;
  snoozeNudges: (minutes: number) => Promise<void>;
  triggerTestCheckin: (period?: 'morning' | 'evening') => Promise<void>;
  triggerTestNudge: (reason?: 'distraction' | 'idle' | 'break', app?: string) => Promise<void>;
  triggerTestBreakNudge: () => Promise<void>;
}

declare global {
  interface Window {
    groundedDesktop?: GroundedDesktopBridge;
  }
}

export function getDesktopBridge(): GroundedDesktopBridge | null {
  if (typeof window === 'undefined') return null;
  return window.groundedDesktop ?? null;
}
