import { clipboard } from 'electron';
import { execFile, execFileSync } from 'child_process';
import * as path from 'path';
import { hideSearchWindow } from './window-manager';

const HELPER_EXE = path.join(__dirname, '..', '..', 'assets', 'paste-helper.exe');

let savedHwnd = '';

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Capture the current foreground window handle.
 * Call this BEFORE showing the search popup so we know where to paste later.
 */
export function captureTargetWindow(): void {
  try {
    savedHwnd = execFileSync(HELPER_EXE, { timeout: 2000 }).toString().trim();
  } catch {
    savedHwnd = '';
  }
}

/** No-op — kept for API compatibility with main.ts */
export function warmUpPowerShell(): void {
  // The paste helper is a pre-compiled exe, no warm-up needed
}

/**
 * Paste the given text into the previously-focused application.
 *
 * 1. Write text to clipboard
 * 2. Hide the search popup
 * 3. Explicitly restore focus to the saved target window via SetForegroundWindow
 * 4. Send Ctrl+V via keybd_event
 */
export async function pasteText(text: string): Promise<void> {
  clipboard.writeText(text);
  hideSearchWindow();

  if (!savedHwnd) {
    return;
  }

  await sleep(150);

  return new Promise<void>((resolve) => {
    execFile(HELPER_EXE, [savedHwnd], (error) => {
      if (error) {
        console.error('Paste failed:', error.message);
      }
      resolve();
    });
  });
}
