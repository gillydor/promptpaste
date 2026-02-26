/** A single prompt entry loaded from a .md file */
export interface PromptEntry {
  /** Display title (filename without .md extension) */
  title: string;
  /** Full markdown body with frontmatter stripped */
  body: string;
  /** Absolute path to the .md file */
  filePath: string;
}

/** Persisted application settings */
export interface AppSettings {
  /** Absolute path to the folder containing .md prompt files */
  promptsFolder: string;
  /** Whether the app should launch on Windows startup */
  autoStart: boolean;
}

/** IPC channel names used between main and renderer processes */
export const IpcChannels = {
  // Search window
  GET_PROMPTS: 'get-prompts',
  SEARCH_PROMPTS: 'search-prompts',
  SELECT_PROMPT: 'select-prompt',
  CLOSE_SEARCH: 'close-search',
  PROMPTS_UPDATED: 'prompts-updated',

  // Settings window
  GET_SETTINGS: 'get-settings',
  BROWSE_FOLDER: 'browse-folder',
  SET_PROMPTS_FOLDER: 'set-prompts-folder',
  SET_AUTO_START: 'set-auto-start',
  SETTINGS_UPDATED: 'settings-updated',
} as const;
