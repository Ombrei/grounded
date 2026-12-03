import path from 'node:path';
import { BrowserWindow, screen } from 'electron';
import { DesktopConfig, saveDesktopConfig } from './config';

const HUD_WIDTH = 320;
const HUD_EXPANDED_HEIGHT = 420;
const HUD_COLLAPSED_HEIGHT = 56;

export class WindowManager {
  hudWindow: BrowserWindow | null = null;
  mainWindow: BrowserWindow | null = null;
  checkinWindow: BrowserWindow | null = null;
  nudgeWindow: BrowserWindow | null = null;
  isQuitting = false;

  constructor(private getConfig: () => DesktopConfig, private setConfig: (c: DesktopConfig) => void) {}

  private getPreloadPath(): string {
    return path.join(__dirname, 'preload.js');
  }

  private getIconPath(): string {
    return path.join(__dirname, '..', 'assets', 'icon.png');
  }

  createHudWindow(): BrowserWindow {
    if (this.hudWindow && !this.hudWindow.isDestroyed()) {
      this.hudWindow.show();
      return this.hudWindow;
    }

    const cfg = this.getConfig();
    const display = screen.getPrimaryDisplay().workArea;
    const x = typeof cfg.hudX === 'number' ? cfg.hudX : display.x + display.width - HUD_WIDTH - 20;
    const y = typeof cfg.hudY === 'number' ? cfg.hudY : display.y + 24;
    const height = cfg.hudCollapsed ? HUD_COLLAPSED_HEIGHT : HUD_EXPANDED_HEIGHT;

    const win = new BrowserWindow({
      width: HUD_WIDTH,
      height,
      x,
      y,
      frame: false,
      transparent: true,
      resizable: false,
      skipTaskbar: true,
      alwaysOnTop: cfg.alwaysOnTop,
      icon: this.getIconPath(),
      webPreferences: {
        preload: this.getPreloadPath(),
        contextIsolation: true,
        nodeIntegration: false,
      },
    });

    win.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: false });
    win.loadURL(`${cfg.webAppUrl}/hud`);

    win.on('moved', () => {
      if (win.isDestroyed()) return;
      const [nx, ny] = win.getPosition();
      const current = this.getConfig();
      const updated = { ...current, hudX: nx, hudY: ny };
      this.setConfig(updated);
      saveDesktopConfig(updated);
    });

    win.on('closed', () => {
      this.hudWindow = null;
    });

    this.hudWindow = win;
    return win;
  }

  toggleHudCollapse(collapsed?: boolean): boolean {
    const cfg = this.getConfig();
    const next = typeof collapsed === 'boolean' ? collapsed : !cfg.hudCollapsed;
    const updated = { ...cfg, hudCollapsed: next };
    this.setConfig(updated);
    saveDesktopConfig(updated);

    if (this.hudWindow && !this.hudWindow.isDestroyed()) {
      this.hudWindow.setSize(HUD_WIDTH, next ? HUD_COLLAPSED_HEIGHT : HUD_EXPANDED_HEIGHT, true);
    }
    return next;
  }

  toggleAlwaysOnTop(): boolean {
    const cfg = this.getConfig();
    const next = !cfg.alwaysOnTop;
    const updated = { ...cfg, alwaysOnTop: next };
    this.setConfig(updated);
    saveDesktopConfig(updated);

    if (this.hudWindow && !this.hudWindow.isDestroyed()) {
      this.hudWindow.setAlwaysOnTop(next);
    }
    return next;
  }

  openMainWindow(route: string = '/'): BrowserWindow {
    const cfg = this.getConfig();
    const targetUrl = `${cfg.webAppUrl}${route}`;

    if (this.mainWindow && !this.mainWindow.isDestroyed()) {
      if (this.mainWindow.webContents.getURL() !== targetUrl) {
        this.mainWindow.loadURL(targetUrl);
      }
      this.mainWindow.show();
      this.mainWindow.focus();
      return this.mainWindow;
    }

    const win = new BrowserWindow({
      width: 1120,
      height: 760,
      backgroundColor: '#14181c',
      autoHideMenuBar: true,
      icon: this.getIconPath(),
      webPreferences: {
        preload: this.getPreloadPath(),
        contextIsolation: true,
        nodeIntegration: false,
      },
    });

    win.loadURL(targetUrl);
    win.on('close', (e) => {
      if (!this.isQuitting) {
        e.preventDefault();
        win.hide();
      }
    });
    win.on('closed', () => {
      this.mainWindow = null;
    });

    this.mainWindow = win;
    return win;
  }

  showCheckinWindow(period: 'morning' | 'evening'): void {
    const cfg = this.getConfig();
    if (this.checkinWindow && !this.checkinWindow.isDestroyed()) {
      this.checkinWindow.loadURL(`${cfg.webAppUrl}/checkin?period=${period}`);
      this.checkinWindow.show();
      return;
    }

    const win = new BrowserWindow({
      width: 460,
      height: 540,
      frame: false,
      transparent: true,
      resizable: false,
      alwaysOnTop: true,
      center: true,
      icon: this.getIconPath(),
      webPreferences: {
        preload: this.getPreloadPath(),
        contextIsolation: true,
        nodeIntegration: false,
      },
    });

    win.loadURL(`${cfg.webAppUrl}/checkin?period=${period}`);
    win.on('closed', () => {
      this.checkinWindow = null;
    });
    this.checkinWindow = win;
  }

  hideHud(): void {
    if (this.hudWindow && !this.hudWindow.isDestroyed()) {
      this.hudWindow.hide();
    }
  }

  restoreHud(): void {
    if (this.hudWindow && !this.hudWindow.isDestroyed()) {
      this.hudWindow.showInactive();
    } else {
      this.createHudWindow();
    }
  }

  showNudgeWindow(
    reason: 'distraction' | 'idle' | 'break',
    appName: string,
    extra?: { elapsedMinutes?: number }
  ): void {
    const cfg = this.getConfig();
    const display = screen.getPrimaryDisplay().workArea;
    const width = 370;
    const height = reason === 'break' ? 248 : 220;
    const x = display.x + display.width - width - 20;
    const y = display.y + display.height - height - 20;
    const elapsedPart =
      typeof extra?.elapsedMinutes === 'number'
        ? `&elapsed=${encodeURIComponent(String(extra.elapsedMinutes))}`
        : '';
    const url = `${cfg.webAppUrl}/nudge?reason=${encodeURIComponent(reason)}&app=${encodeURIComponent(appName)}${elapsedPart}`;

    if (this.nudgeWindow && !this.nudgeWindow.isDestroyed()) {
      this.nudgeWindow.loadURL(url);
      this.nudgeWindow.showInactive();
      return;
    }

    const win = new BrowserWindow({
      width,
      height,
      x,
      y,
      frame: false,
      transparent: true,
      resizable: false,
      skipTaskbar: true,
      alwaysOnTop: true,
      show: false,
      focusable: true,
      icon: this.getIconPath(),
      webPreferences: {
        preload: this.getPreloadPath(),
        contextIsolation: true,
        nodeIntegration: false,
      },
    });

    win.loadURL(url);
    win.once('ready-to-show', () => {
      if (!win.isDestroyed()) {
        win.showInactive(); // Never steal keyboard focus from the user
      }
    });
    win.on('closed', () => {
      this.nudgeWindow = null;
    });
    this.nudgeWindow = win;
  }
}
