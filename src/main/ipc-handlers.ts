import { ipcMain, dialog, BrowserWindow } from 'electron';
import Fuse from 'fuse.js';
import { IpcChannels, PromptEntry } from '../shared/types';
import { loadPrompts } from './prompt-loader';
import {
  getSettings,
  setPromptsFolder,
  setAutoStart as storeSetAutoStart,
  getFavourites,
  toggleFavourite,
} from './settings-store';
import { pasteText } from './paste-service';
import { setAutoStart as osSetAutoStart } from './auto-start';
import { startWatching } from './file-watcher';
import { getSearchWindow, getSettingsWindow } from './window-manager';

let cachedPrompts: PromptEntry[] = [];
let fuse: Fuse<PromptEntry> = new Fuse([], { keys: ['title'], threshold: 0.4, distance: 100 });

/** Sort prompts: favourites first (alphabetical), then the rest (alphabetical) */
function sortWithFavourites(prompts: PromptEntry[]): PromptEntry[] {
  return [...prompts].sort((a, b) => {
    if (a.isFavourite && !b.isFavourite) return -1;
    if (!a.isFavourite && b.isFavourite) return 1;
    return a.title.localeCompare(b.title);
  });
}

export function getCachedPrompts(): PromptEntry[] {
  return cachedPrompts;
}

export function setCachedPrompts(prompts: PromptEntry[]): void {
  cachedPrompts = sortWithFavourites(prompts);
  fuse = new Fuse(cachedPrompts, { keys: ['title'], threshold: 0.4, distance: 100 });
}

function broadcastPromptsUpdate(): void {
  const searchWin = getSearchWindow();
  if (searchWin) {
    searchWin.webContents.send(IpcChannels.PROMPTS_UPDATED, cachedPrompts);
  }
}

export function registerIpcHandlers(): void {
  // --- Search window handlers ---

  ipcMain.handle(IpcChannels.GET_PROMPTS, () => {
    return cachedPrompts;
  });

  ipcMain.handle(IpcChannels.SEARCH_PROMPTS, (_event, query: string) => {
    if (!query || !query.trim()) return cachedPrompts;
    const results = fuse.search(query).map((r) => r.item);
    return sortWithFavourites(results);
  });

  ipcMain.handle(IpcChannels.SELECT_PROMPT, async (_event, body: string) => {
    try {
      await pasteText(body);
    } catch (err) {
      console.error('Paste failed:', err);
    }
  });

  ipcMain.handle(IpcChannels.TOGGLE_FAVOURITE, (_event, title: string) => {
    const favs = toggleFavourite(title);
    const favSet = new Set(favs);
    // Update isFavourite on all cached prompts
    for (const p of cachedPrompts) {
      p.isFavourite = favSet.has(p.title);
    }
    cachedPrompts = sortWithFavourites(cachedPrompts);
    fuse = new Fuse(cachedPrompts, { keys: ['title'], threshold: 0.4, distance: 100 });
    broadcastPromptsUpdate();
    return cachedPrompts;
  });

  ipcMain.on(IpcChannels.CLOSE_SEARCH, () => {
    const win = getSearchWindow();
    if (win) win.hide();
  });

  // --- Settings window handlers ---

  ipcMain.handle(IpcChannels.GET_SETTINGS, () => {
    const settings = getSettings();
    return { ...settings, promptCount: cachedPrompts.length };
  });

  ipcMain.handle(IpcChannels.BROWSE_FOLDER, async () => {
    const settingsWin = getSettingsWindow();
    const parent = settingsWin || undefined;
    const result = await dialog.showOpenDialog(parent as BrowserWindow, {
      properties: ['openDirectory'],
      title: 'Select Prompts Folder',
    });
    if (result.canceled || result.filePaths.length === 0) return null;
    return result.filePaths[0];
  });

  ipcMain.handle(
    IpcChannels.SET_PROMPTS_FOLDER,
    (_event, folder: string) => {
      setPromptsFolder(folder);
      const favs = getFavourites();

      cachedPrompts = loadPrompts(folder, favs);
      cachedPrompts = sortWithFavourites(cachedPrompts);
      fuse = new Fuse(cachedPrompts, { keys: ['title'], threshold: 0.4, distance: 100 });

      startWatching(folder, (prompts) => {
        // Re-apply favourites to freshly loaded prompts
        const currentFavs = getFavourites();
        const favSet = new Set(currentFavs);
        for (const p of prompts) {
          p.isFavourite = favSet.has(p.title);
        }
        setCachedPrompts(prompts);
        broadcastPromptsUpdate();
        const settingsWin = getSettingsWindow();
        if (settingsWin) {
          settingsWin.webContents.send(IpcChannels.SETTINGS_UPDATED, {
            promptCount: cachedPrompts.length,
          });
        }
      });

      broadcastPromptsUpdate();

      return { promptCount: cachedPrompts.length };
    }
  );

  ipcMain.handle(IpcChannels.SET_AUTO_START, (_event, enabled: boolean) => {
    storeSetAutoStart(enabled);
    osSetAutoStart(enabled);
  });
}
