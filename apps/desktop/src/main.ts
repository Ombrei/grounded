import path from 'node:path';
import { app, BrowserWindow, ipcMain, Menu, nativeImage, Tray } from 'electron';
import { DesktopConfig, loadDesktopConfig, saveDesktopConfig } from './config';
import { AwarenessMonitor } from './monitor';
import { WindowManager } from './windows';

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
}

let config: DesktopConfig;
let tray: Tray | null = null;
let windows: WindowManager;
let monitor: AwarenessMonitor;

function applyAutoStart(enabled: boolean) {
  if (process.platform === 'win32' || process.platform === 'darwin') {
    app.setLoginItemSettings({ openAtLogin: enabled });
  }
}

function rebuildTrayMenu() {
  if (!tray) return;
  const menu = Menu.buildFromTemplate([
    {
      label: 'Show / Hide Floating HUD',
      click: () => {
        if (windows.hudWindow && !windows.hudWindow.isDestroyed()) {
          if (windows.hudWindow.isVisible()) windows.hudWindow.hide();
          else windows.hudWindow.show();
        } else {
          windows.createHudWindow();
        }
      },
    },
    {
      label: 'Open Full Cockpit',
      click: () => windows.openMainWindow('/'),
    },
    { type: 'separator' },
    {
      label: 'Always on Top (HUD)',
      type: 'checkbox',
      checked: config.alwaysOnTop,
      click: () => {
        windows.toggleAlwaysOnTop();
        rebuildTrayMenu();
      },
    },
    {
      label: 'Start with Windows',
      type: 'checkbox',
      checked: config.autoStart,
      click: () => {
        config = { ...config, autoStart: !config.autoStart };
        saveDesktopConfig(config);
        applyAutoStart(config.autoStart);
        rebuildTrayMenu();
      },
    },
    { type: 'separator' },
    {
      label: 'Morning Check-in Popup',
      click: () => windows.showCheckinWindow('morning'),
    },
    {
      label: 'Test Gentle Nudge',
      click: () => windows.showNudgeWindow('distraction', 'YouTube'),
    },
    {
      label: 'Pause Nudges for 1 Hour',
      click: () => monitor.snooze(60),
    },
    { type: 'separator' },
    {
      label: 'Quit Grounded',
      click: () => {
        windows.isQuitting = true;
        monitor.stop();
        app.quit();
      },
    },
  ]);
  tray.setContextMenu(menu);
}

app.on('second-instance', () => {
  if (windows) {
    windows.openMainWindow('/');
  }
});

app.whenReady().then(() => {
  config = loadDesktopConfig();
  applyAutoStart(config.autoStart);

  windows = new WindowManager(
    () => config,
    (next) => {
      config = next;
    }
  );

  monitor = new AwarenessMonitor(
    () => config,
    (next) => {
      config = next;
    },
    {
      onCheckinDue: (period) => windows.showCheckinWindow(period),
      onNudgeDue: (reason, appName) => windows.showNudgeWindow(reason, appName),
    }
  );

  const trayIconPath = path.join(__dirname, '..', 'assets', 'tray.png');
  const icon = nativeImage.createFromPath(trayIconPath);
  tray = new Tray(icon);
  tray.setToolTip('Grounded — ADHD Habit HUD');
  tray.on('double-click', () => windows.openMainWindow('/'));
  rebuildTrayMenu();

  windows.createHudWindow();
  monitor.start();
});

app.on('window-all-closed', () => {
  // Stay alive in Windows tray even if all windows are hidden
});

app.on('before-quit', () => {
  if (windows) windows.isQuitting = true;
  if (monitor) monitor.stop();
});

ipcMain.handle('desktop:get-config', () => config);

ipcMain.handle('desktop:update-config', (_ev, patch: Partial<DesktopConfig>) => {
  config = { ...config, ...patch };
  saveDesktopConfig(config);
  if (typeof patch.autoStart === 'boolean') {
    applyAutoStart(patch.autoStart);
  }
  rebuildTrayMenu();
  return config;
});

ipcMain.handle('desktop:toggle-hud-collapse', (_ev, collapsed?: boolean) =>
  windows.toggleHudCollapse(collapsed)
);

ipcMain.handle('desktop:toggle-always-on-top', () => {
  const next = windows.toggleAlwaysOnTop();
  rebuildTrayMenu();
  return next;
});

ipcMain.handle('desktop:open-main', (_ev, route?: string) => {
  windows.openMainWindow(route || '/');
});

ipcMain.handle('desktop:close-popup', (ev) => {
  const win = BrowserWindow.fromWebContents(ev.sender);
  if (win && !win.isDestroyed()) {
    win.close();
  }
});

ipcMain.handle('desktop:snooze-nudges', (_ev, minutes: number) => {
  monitor.snooze(minutes);
});

ipcMain.handle('desktop:test-checkin', (_ev, period?: 'morning' | 'evening') => {
  windows.showCheckinWindow(period || 'morning');
});

ipcMain.handle(
  'desktop:test-nudge',
  (_ev, reason?: 'distraction' | 'idle', appName?: string) => {
    windows.showNudgeWindow(reason || 'distraction', appName || 'YouTube');
  }
);
