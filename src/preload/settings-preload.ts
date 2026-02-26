import { contextBridge, ipcRenderer } from 'electron';

// IPC channel names (inlined to avoid cross-directory imports in sandboxed preload)
const Ch = {
  GET_SETTINGS: 'get-settings',
  BROWSE_FOLDER: 'browse-folder',
  SET_PROMPTS_FOLDER: 'set-prompts-folder',
  SET_AUTO_START: 'set-auto-start',
  SETTINGS_UPDATED: 'settings-updated',
} as const;

contextBridge.exposeInMainWorld('promptPaste', {
  getSettings: (): Promise<{ promptsFolder: string; autoStart: boolean; promptCount: number }> =>
    ipcRenderer.invoke(Ch.GET_SETTINGS),

  browseFolder: (): Promise<string | null> =>
    ipcRenderer.invoke(Ch.BROWSE_FOLDER),

  setPromptsFolder: (folder: string): Promise<{ promptCount: number }> =>
    ipcRenderer.invoke(Ch.SET_PROMPTS_FOLDER, folder),

  setAutoStart: (enabled: boolean): Promise<void> =>
    ipcRenderer.invoke(Ch.SET_AUTO_START, enabled),

  onSettingsUpdated: (callback: (data: { promptCount: number }) => void): void => {
    ipcRenderer.on(Ch.SETTINGS_UPDATED, (_event, data) => {
      callback(data);
    });
  },
});
