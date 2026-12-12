import { ChildProcessWithoutNullStreams, spawn } from 'node:child_process';
import { powerMonitor } from 'electron';
import { getLocalDateKey } from '@grounded/shared';
import { DesktopConfig, saveDesktopConfig } from './config';

export interface ActiveWindowSample {
  processName: string;
  windowTitle: string;
  isFullscreen: boolean;
}

const CALL_APP_KEYWORDS = ['zoom', 'teams', 'google meet', 'webex'];

const PS_MONITOR_SCRIPT = `
Add-Type -TypeDefinition @"
using System;
using System.Diagnostics;
using System.Runtime.InteropServices;
using System.Text;

public static class GroundedWin32 {
  [StructLayout(LayoutKind.Sequential)]
  public struct RECT { public int Left; public int Top; public int Right; public int Bottom; }

  [StructLayout(LayoutKind.Sequential)]
  public struct MONITORINFO {
    public int cbSize;
    public RECT rcMonitor;
    public RECT rcWork;
    public uint dwFlags;
  }

  [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] public static extern int GetWindowText(IntPtr hWnd, StringBuilder text, int count);
  [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr hWnd, out uint lpdwProcessId);
  [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr hWnd, out RECT lpRect);
  [DllImport("user32.dll")] public static extern IntPtr MonitorFromWindow(IntPtr hwnd, uint dwFlags);
  [DllImport("user32.dll")] public static extern bool GetMonitorInfo(IntPtr hMonitor, ref MONITORINFO lpmi);

  public static string SampleJson() {
    IntPtr hwnd = GetForegroundWindow();
    if (hwnd == IntPtr.Zero) return "{\\"processName\\":\\"\\",\\"windowTitle\\":\\"\\",\\"isFullscreen\\":false}";
    StringBuilder sb = new StringBuilder(512);
    GetWindowText(hwnd, sb, sb.Capacity);
    string title = sb.ToString();
    uint pid = 0;
    GetWindowThreadProcessId(hwnd, out pid);
    string procName = "";
    try {
      if (pid > 0) procName = Process.GetProcessById((int)pid).ProcessName;
    } catch {}
    bool full = false;
    RECT wr;
    if (GetWindowRect(hwnd, out wr)) {
      IntPtr mon = MonitorFromWindow(hwnd, 2);
      MONITORINFO mi = new MONITORINFO();
      mi.cbSize = Marshal.SizeOf(typeof(MONITORINFO));
      if (GetMonitorInfo(mon, ref mi)) {
        full = (wr.Left <= mi.rcMonitor.Left && wr.Top <= mi.rcMonitor.Top && wr.Right >= mi.rcMonitor.Right && wr.Bottom >= mi.rcMonitor.Bottom);
      }
    }
    string escProc = procName.Replace("\\\\", "\\\\\\\\").Replace("\\"", "\\\\\\"");
    string escTitle = title.Replace("\\\\", "\\\\\\\\").Replace("\\"", "\\\\\\"").Replace("\\r", " ").Replace("\\n", " ");
    return "{\\"processName\\":\\"" + escProc + "\\",\\"windowTitle\\":\\"" + escTitle + "\\",\\"isFullscreen\\":" + (full ? "true" : "false") + "}";
  }
}
"@
while ($true) {
  try {
    Write-Output ([GroundedWin32]::SampleJson())
  } catch {}
  Start-Sleep -Seconds 3
}
`;

export class AwarenessMonitor {
  private psProc: ChildProcessWithoutNullStreams | null = null;
  private idleTimer: NodeJS.Timeout | null = null;
  private breakTimer: NodeJS.Timeout | null = null;
  private snoozedUntil = 0;
  private lastNudgeAt = 0;
  private lastBreakNudgeAt = 0;
  private lastRuleNudgeAt = new Map<string, number>();
  private wasIdleLong = false;
  private fullscreenSince: number | null = null;
  private nonFullscreenSince: number | null = null;
  private autoEnteredRelax = false;
  private studyShieldActive = false;
  private studyAllowYoutube = false;
  private latestSample: ActiveWindowSample = {
    processName: '',
    windowTitle: '',
    isFullscreen: false,
  };

  constructor(
    private getConfig: () => DesktopConfig,
    private setConfig: (c: DesktopConfig) => void,
    private callbacks: {
      onCheckinDue: (period: 'morning' | 'evening') => void;
      onNudgeDue: (reason: 'distraction' | 'idle', appName: string) => void;
      onBreakNudgeDue: (elapsedMinutes: number, isFullscreen: boolean) => void;
      onAutoRelaxChange: (enabled: boolean) => void;
    }
  ) {}

  start(): void {
    if (process.platform === 'win32') {
      this.startPowerShellSampler();
    }
    this.startIdleAndUnlockWatchers();
    this.startBreakTimer();
  }

  stop(): void {
    if (this.idleTimer) {
      clearInterval(this.idleTimer);
      this.idleTimer = null;
    }
    if (this.breakTimer) {
      clearInterval(this.breakTimer);
      this.breakTimer = null;
    }
    if (this.psProc && !this.psProc.killed) {
      this.psProc.kill();
      this.psProc = null;
    }
  }

  snooze(minutes: number): void {
    this.snoozedUntil = Date.now() + Math.max(1, minutes) * 60_000;
  }

  onRelaxModeToggled(enabled: boolean, isAuto = false): void {
    if (enabled) {
      this.lastBreakNudgeAt = Date.now();
      this.autoEnteredRelax = isAuto;
    } else {
      this.lastBreakNudgeAt = 0;
      this.autoEnteredRelax = false;
    }
  }

  setStudyShield(active: boolean, allowYoutube: boolean): void {
    this.studyShieldActive = active;
    this.studyAllowYoutube = allowYoutube;
  }

  isCurrentlyFullscreen(): boolean {
    return this.latestSample.isFullscreen;
  }

  private isCallAppActive(): boolean {
    const haystack = `${this.latestSample.processName} ${this.latestSample.windowTitle}`.toLowerCase();
    return CALL_APP_KEYWORDS.some((kw) => haystack.includes(kw));
  }

  private isPausedByContext(): boolean {
    if (this.getConfig().relaxMode) return true;
    if (Date.now() < this.snoozedUntil) return true;
    if (this.latestSample.isFullscreen) return true;
    return this.isCallAppActive();
  }

  private startBreakTimer(): void {
    this.breakTimer = setInterval(() => {
      const cfg = this.getConfig();
      if (!cfg.relaxMode || !cfg.relaxStartedAt) return;
      const now = Date.now();
      const intervalMs = Math.max(15, cfg.relaxIntervalMinutes || 60) * 60_000;
      const anchor = this.lastBreakNudgeAt || new Date(cfg.relaxStartedAt).getTime();
      if (now - anchor >= intervalMs) {
        this.lastBreakNudgeAt = now;
        const startedMs = new Date(cfg.relaxStartedAt).getTime();
        const elapsedMinutes = Math.max(
          cfg.relaxIntervalMinutes || 60,
          Math.round((now - startedMs) / 60_000)
        );
        this.callbacks.onBreakNudgeDue(elapsedMinutes, this.latestSample.isFullscreen);
      }
    }, 15_000);
  }

  private startPowerShellSampler(): void {
    const encoded = Buffer.from(PS_MONITOR_SCRIPT, 'utf16le').toString('base64');
    this.psProc = spawn(
      'powershell.exe',
      ['-NoProfile', '-NonInteractive', '-EncodedCommand', encoded],
      { windowsHide: true }
    );

    let buffer = '';
    this.psProc.stdout.on('data', (chunk: Buffer) => {
      buffer += chunk.toString('utf8');
      const lines = buffer.split(/\r?\n/);
      buffer = lines.pop() ?? '';
      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed.startsWith('{')) continue;
        try {
          const sample = JSON.parse(trimmed) as ActiveWindowSample;
          this.latestSample = sample;
          this.evaluateDistraction(sample);
        } catch {
          // ignore malformed line
        }
      }
    });

    this.psProc.on('error', () => {
      this.psProc = null;
    });
  }

  private evaluateDistraction(sample: ActiveWindowSample): void {
    const cfg = this.getConfig();
    const now = Date.now();

    // Optional hands-free auto-detect for fullscreen games (excluding video calls)
    if (cfg.autoDetectFullscreenGames) {
      if (sample.isFullscreen && !this.isCallAppActive()) {
        this.nonFullscreenSince = null;
        if (this.fullscreenSince === null) this.fullscreenSince = now;
        if (!cfg.relaxMode && now - this.fullscreenSince >= 120_000) {
          this.callbacks.onAutoRelaxChange(true);
        }
      } else {
        this.fullscreenSince = null;
        if (this.autoEnteredRelax && cfg.relaxMode) {
          if (this.nonFullscreenSince === null) this.nonFullscreenSince = now;
          if (now - this.nonFullscreenSince >= 120_000) {
            this.nonFullscreenSince = null;
            this.callbacks.onAutoRelaxChange(false);
          }
        }
      }
    }

    if (this.isPausedByContext()) return;
    const cooldownMinutes = this.studyShieldActive
      ? Math.min(3, Math.max(1, cfg.cooldownMinutes))
      : Math.max(5, cfg.cooldownMinutes);
    const cooldownMs = cooldownMinutes * 60_000;
    if (now - this.lastNudgeAt < cooldownMs) return;

    const haystack = `${sample.processName} ${sample.windowTitle}`.toLowerCase();
    if (!haystack.trim() || haystack.includes('grounded')) return;

    for (const rule of cfg.distractionRules) {
      if (!rule.enabled || !rule.match.trim()) continue;
      if (
        this.studyShieldActive &&
        this.studyAllowYoutube &&
        rule.match.toLowerCase().includes('youtube')
      ) {
        continue;
      }
      if (haystack.includes(rule.match.toLowerCase())) {
        const prevRuleAt = this.lastRuleNudgeAt.get(rule.id) ?? 0;
        if (now - prevRuleAt < cooldownMs) continue;
        this.lastNudgeAt = now;
        this.lastRuleNudgeAt.set(rule.id, now);
        const label = this.studyShieldActive
          ? `${rule.label} (Study Shield)`
          : rule.label;
        this.callbacks.onNudgeDue('distraction', label);
        break;
      }
    }
  }

  private startIdleAndUnlockWatchers(): void {
    this.idleTimer = setInterval(() => {
      const cfg = this.getConfig();
      const idleSec = powerMonitor.getSystemIdleTime();
      const thresholdSec = Math.max(2, cfg.idleReturnMinutes) * 60;

      if (idleSec >= thresholdSec) {
        this.wasIdleLong = true;
      } else if (this.wasIdleLong && idleSec < 15) {
        this.wasIdleLong = false;
        const now = Date.now();
        const cooldownMs = Math.max(5, cfg.cooldownMinutes) * 60_000;
        if (!this.isPausedByContext() && now - this.lastNudgeAt >= cooldownMs) {
          this.lastNudgeAt = now;
          this.callbacks.onNudgeDue('idle', 'Idle Return');
        }
      }
    }, 5000);

    const checkWindowGreeting = () => {
      const cfg = this.getConfig();
      const now = new Date();
      const hour = now.getHours();
      const todayKey = getLocalDateKey(now);

      if (
        hour >= cfg.morningStartHour &&
        hour < cfg.morningEndHour &&
        cfg.lastMorningCheckinDate !== todayKey
      ) {
        const updated = { ...cfg, lastMorningCheckinDate: todayKey };
        this.setConfig(updated);
        saveDesktopConfig(updated);
        this.callbacks.onCheckinDue('morning');
        return;
      }

      if (
        hour >= cfg.eveningStartHour &&
        hour <= cfg.eveningEndHour &&
        cfg.lastEveningCheckinDate !== todayKey
      ) {
        const updated = { ...cfg, lastEveningCheckinDate: todayKey };
        this.setConfig(updated);
        saveDesktopConfig(updated);
        this.callbacks.onCheckinDue('evening');
      }
    };

    powerMonitor.on('unlock-screen', checkWindowGreeting);
    powerMonitor.on('resume', checkWindowGreeting);
    setTimeout(checkWindowGreeting, 4000);
  }
}
