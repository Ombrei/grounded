import { contextBridge, ipcRenderer } from 'electron';

contextBridge.exposeInMainWorld('groundedDesktop', {
  isDesktop: true,
  getConfig: () => ipcRenderer.invoke('desktop:get-config'),
  updateConfig: (patch: Record<string, unknown>) =>
    ipcRenderer.invoke('desktop:update-config', patch),
  toggleHudCollapse: (collapsed?: boolean) =>
    ipcRenderer.invoke('desktop:toggle-hud-collapse', collapsed),
  toggleAlwaysOnTop: () => ipcRenderer.invoke('desktop:toggle-always-on-top'),
  openMainApp: (route?: string) => ipcRenderer.invoke('desktop:open-main', route),
  closeCurrentPopup: () => ipcRenderer.invoke('desktop:close-popup'),
  snoozeNudges: (minutes: number) => ipcRenderer.invoke('desktop:snooze-nudges', minutes),
  triggerTestCheckin: (period?: 'morning' | 'evening') =>
    ipcRenderer.invoke('desktop:test-checkin', period),
  triggerTestNudge: (reason?: 'distraction' | 'idle', appName?: string) =>
    ipcRenderer.invoke('desktop:test-nudge', reason, appName),
});
