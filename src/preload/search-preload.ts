import { contextBridge, ipcRenderer } from 'electron';

// IPC channel names (inlined to avoid cross-directory imports in sandboxed preload)
const Ch = {
  GET_PROMPTS: 'get-prompts',
  SEARCH_PROMPTS: 'search-prompts',
  SELECT_PROMPT: 'select-prompt',
  TOGGLE_FAVOURITE: 'toggle-favourite',
  CLOSE_SEARCH: 'close-search',
  PROMPTS_UPDATED: 'prompts-updated',
} as const;

contextBridge.exposeInMainWorld('promptPaste', {
  getPrompts: (): Promise<any[]> =>
    ipcRenderer.invoke(Ch.GET_PROMPTS),

  searchPrompts: (query: string): Promise<any[]> =>
    ipcRenderer.invoke(Ch.SEARCH_PROMPTS, query),

  selectPrompt: (body: string): Promise<void> =>
    ipcRenderer.invoke(Ch.SELECT_PROMPT, body),

  toggleFavourite: (title: string): Promise<any[]> =>
    ipcRenderer.invoke(Ch.TOGGLE_FAVOURITE, title),

  closeSearch: (): void =>
    ipcRenderer.send(Ch.CLOSE_SEARCH),

  onPromptsUpdated: (callback: (prompts: any[]) => void): void => {
    ipcRenderer.on(Ch.PROMPTS_UPDATED, (_event, prompts) => {
      callback(prompts);
    });
  },

  onFocusSearch: (callback: () => void): void => {
    ipcRenderer.on('focus-search', () => {
      callback();
    });
  },
});
