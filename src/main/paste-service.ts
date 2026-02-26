import { clipboard } from 'electron';
import { execFile, ChildProcess } from 'child_process';
import { hideSearchWindow } from './window-manager';

const PS_SCRIPT =
  "Add-Type -AssemblyName System.Windows.Forms; [System.Windows.Forms.SendKeys]::SendWait('^v')";

let warmProcess: ChildProcess | null = null;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Pre-spawn a PowerShell process so the first paste isn't slow.
 * The process simply exits immediately — its purpose is to warm the
 * PowerShell JIT / assembly cache for this session.
 */
export function warmUpPowerShell(): void {
  try {
    warmProcess = execFile(
      'powershell.exe',
      ['-NoProfile', '-Command', 'exit 0'],
      () => {
        warmProcess = null;
      }
    );
  } catch {
    // Non-critical — paste will still work, just slightly slower first time
  }
}

/**
 * Paste the given text into the previously-focused application.
 *
 * 1. Write text to clipboard
 * 2. Hide the search popup (returns OS focus to previous app)
 * 3. Wait for focus transfer
 * 4. Simulate Ctrl+V via PowerShell SendKeys
 */
export async function pasteText(text: string): Promise<void> {
  clipboard.writeText(text);
  hideSearchWindow();

  // Wait for the OS to transfer focus back to the previous application
  await sleep(150);

  return new Promise<void>((resolve, reject) => {
    execFile(
      'powershell.exe',
      ['-NoProfile', '-NoLogo', '-Command', PS_SCRIPT],
      (error) => {
        if (error) {
          console.error('Paste simulation failed:', error.message);
          reject(error);
        } else {
          resolve();
        }
      }
    );
  });
}
