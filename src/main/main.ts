import { app } from 'electron';
import { createSearchWindow } from './window-manager';
import { createTray } from './tray';
import { registerGlobalShortcut, unregisterGlobalShortcut } from './global-shortcut';
import { registerIpcHandlers, setCachedPrompts } from './ipc-handlers';
import { loadPrompts } from './prompt-loader';
import { getSettings, getFavourites } from './settings-store';
import { startWatching } from './file-watcher';
import { warmUpPowerShell } from './paste-service';
import { getSearchWindow, getSettingsWindow } from './window-manager';
import { IpcChannels } from '../shared/types';

// Single-instance lock — if another instance is already running, focus it
const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    const searchWin = getSearchWindow();
    if (searchWin) {
      searchWin.show();
      searchWin.focus();
    }
  });
}

// Prevent the app from quitting when all windows are closed (tray-only mode)
app.on('window-all-closed', () => {
  // Do nothing — the app stays alive in the system tray
});

app.whenReady().then(() => {
  // Register IPC handlers before creating any windows
  registerIpcHandlers();

  // Load prompts from the configured folder
  const settings = getSettings();
  const prompts = loadPrompts(settings.promptsFolder, settings.favourites);
  setCachedPrompts(prompts);

  // Create the search popup (hidden by default)
  createSearchWindow();

  // Start file watcher if a folder is configured
  if (settings.promptsFolder) {
    startWatching(settings.promptsFolder, (updatedPrompts) => {
      const favs = new Set(getFavourites());
      for (const p of updatedPrompts) {
        p.isFavourite = favs.has(p.title);
      }
      setCachedPrompts(updatedPrompts);
      const searchWin = getSearchWindow();
      if (searchWin) {
        searchWin.webContents.send(IpcChannels.PROMPTS_UPDATED, updatedPrompts);
      }
      const settingsWin = getSettingsWindow();
      if (settingsWin) {
        settingsWin.webContents.send(IpcChannels.SETTINGS_UPDATED, {
          promptCount: updatedPrompts.length,
        });
      }
    });
  }

  // System tray
  createTray();

  // Global shortcut
  registerGlobalShortcut();

  // Pre-warm PowerShell for faster first paste
  warmUpPowerShell();
});

app.on('will-quit', () => {
  unregisterGlobalShortcut();
});
