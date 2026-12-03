import fs from 'node:fs';
import path from 'node:path';
import { app } from 'electron';
import { DEFAULT_DISTRACTION_RULES, DistractionRule } from '@grounded/shared';

export interface DesktopConfig {
  webAppUrl: string;
  alwaysOnTop: boolean;
  autoStart: boolean;
  hudCollapsed: boolean;
  hudX?: number;
  hudY?: number;
  cooldownMinutes: number;
  idleReturnMinutes: number;
  relaxMode: boolean;
  relaxStartedAt: string | null;
  relaxIntervalMinutes: number;
  autoDetectFullscreenGames: boolean;
  morningStartHour: number;
  morningEndHour: number;
  eveningStartHour: number;
  eveningEndHour: number;
  lastMorningCheckinDate?: string;
  lastEveningCheckinDate?: string;
  distractionRules: DistractionRule[];
}

const DEFAULT_CONFIG: DesktopConfig = {
  webAppUrl: process.env.GROUNDED_WEB_URL || 'http://localhost:3000',
  alwaysOnTop: true,
  autoStart: false,
  hudCollapsed: false,
  cooldownMinutes: 25,
  idleReturnMinutes: 10,
  relaxMode: false,
  relaxStartedAt: null,
  relaxIntervalMinutes: 60,
  autoDetectFullscreenGames: false,
  morningStartHour: 5,
  morningEndHour: 12,
  eveningStartHour: 18,
  eveningEndHour: 23,
  distractionRules: DEFAULT_DISTRACTION_RULES,
};

function getConfigPath(): string {
  return path.join(app.getPath('userData'), 'grounded-desktop.json');
}

function loadLocalOverrideUrl(): string | undefined {
  try {
    const localFile = path.join(__dirname, '..', 'desktop.config.local.json');
    if (!fs.existsSync(localFile)) return undefined;
    const text = fs.readFileSync(localFile, 'utf8').replace(/^\uFEFF/, '');
    const parsed = JSON.parse(text) as { webAppUrl?: string };
    return parsed.webAppUrl?.trim() || undefined;
  } catch {
    return undefined;
  }
}

export function loadDesktopConfig(): DesktopConfig {
  const localOverrideUrl = loadLocalOverrideUrl();
  try {
    const file = getConfigPath();
    let raw: Partial<DesktopConfig> = {};
    if (fs.existsSync(file)) {
      const text = fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '');
      raw = JSON.parse(text) as Partial<DesktopConfig>;
    }
    const savedUrl =
      raw.webAppUrl && raw.webAppUrl !== 'http://localhost:3000'
        ? raw.webAppUrl
        : undefined;
    const webAppUrl = (
      process.env.GROUNDED_WEB_URL ||
      localOverrideUrl ||
      savedUrl ||
      DEFAULT_CONFIG.webAppUrl
    ).replace(/\/+$/, '');
    const merged: DesktopConfig = {
      ...DEFAULT_CONFIG,
      ...raw,
      webAppUrl,
      distractionRules:
        Array.isArray(raw.distractionRules) && raw.distractionRules.length > 0
          ? raw.distractionRules
          : DEFAULT_DISTRACTION_RULES,
    };
    saveDesktopConfig(merged);
    console.log(`[Grounded] Connecting desktop HUD to ${webAppUrl}`);
    return merged;
  } catch {
    const webAppUrl = (
      process.env.GROUNDED_WEB_URL ||
      localOverrideUrl ||
      DEFAULT_CONFIG.webAppUrl
    ).replace(/\/+$/, '');
    console.log(`[Grounded] Connecting desktop HUD to ${webAppUrl}`);
    return { ...DEFAULT_CONFIG, webAppUrl };
  }
}

export function saveDesktopConfig(config: DesktopConfig): void {
  try {
    const file = getConfigPath();
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, JSON.stringify(config, null, 2), 'utf8');
  } catch {
    // Ignore disk write errors
  }
}
