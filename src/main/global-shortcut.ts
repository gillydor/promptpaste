import { globalShortcut } from 'electron';
import { toggleSearchWindow } from './window-manager';

const SHORTCUT = 'Ctrl+Shift+Space';

export function registerGlobalShortcut(): boolean {
  const success = globalShortcut.register(SHORTCUT, () => {
    toggleSearchWindow();
  });

  if (!success) {
    console.error(`Failed to register global shortcut: ${SHORTCUT}`);
  }

  return success;
}

export function unregisterGlobalShortcut(): void {
  globalShortcut.unregister(SHORTCUT);
}
