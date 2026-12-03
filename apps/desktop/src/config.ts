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
  morningStartHour: 5,
  morningEndHour: 12,
  eveningStartHour: 18,
  eveningEndHour: 23,
  distractionRules: DEFAULT_DISTRACTION_RULES,
};

function getConfigPath(): string {
  return path.join(app.getPath('userData'), 'grounded-desktop.json');
}

export function loadDesktopConfig(): DesktopConfig {
  try {
    const file = getConfigPath();
    if (!fs.existsSync(file)) {
      saveDesktopConfig(DEFAULT_CONFIG);
      return { ...DEFAULT_CONFIG };
    }
    const text = fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '');
    const raw = JSON.parse(text) as Partial<DesktopConfig>;
    const webAppUrl = (
      process.env.GROUNDED_WEB_URL ||
      raw.webAppUrl ||
      DEFAULT_CONFIG.webAppUrl
    ).replace(/\/+$/, '');
    return {
      ...DEFAULT_CONFIG,
      ...raw,
      webAppUrl,
      distractionRules:
        Array.isArray(raw.distractionRules) && raw.distractionRules.length > 0
          ? raw.distractionRules
          : DEFAULT_DISTRACTION_RULES,
    };
  } catch {
    return { ...DEFAULT_CONFIG };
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
