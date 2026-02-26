import * as path from 'path';
import chokidar, { FSWatcher } from 'chokidar';
import { loadPrompts } from './prompt-loader';
import { PromptEntry } from '../shared/types';

let watcher: FSWatcher | null = null;
let debounceTimer: NodeJS.Timeout | null = null;

type PromptsChangedCallback = (prompts: PromptEntry[]) => void;

/**
 * Heuristic: treat UNC paths and non-C/D drives as potentially network-backed
 * (Google Drive, OneDrive mapped drives, NAS, etc.) and enable polling.
 */
function shouldUsePolling(folder: string): boolean {
  if (folder.startsWith('\\\\')) return true;
  const drive = path.parse(folder).root.charAt(0).toUpperCase();
  return drive !== 'C' && drive !== 'D';
}

export function startWatching(
  folder: string,
  onChange: PromptsChangedCallback
): void {
  stopWatching();

  if (!folder) return;

  const usePolling = shouldUsePolling(folder);

  watcher = chokidar.watch(path.join(folder, '*.md'), {
    ignoreInitial: true,
    usePolling,
    interval: usePolling ? 1000 : undefined,
    awaitWriteFinish: {
      stabilityThreshold: 500,
      pollInterval: 100,
    },
  });

  const reload = () => {
    if (debounceTimer) clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
      const prompts = loadPrompts(folder);
      onChange(prompts);
    }, 300);
  };

  watcher.on('add', reload);
  watcher.on('change', reload);
  watcher.on('unlink', reload);
}

export function stopWatching(): void {
  if (debounceTimer) {
    clearTimeout(debounceTimer);
    debounceTimer = null;
  }
  if (watcher) {
    watcher.close();
    watcher = null;
  }
}
