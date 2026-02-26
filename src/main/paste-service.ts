import { clipboard } from 'electron';
import { execFile, ChildProcess } from 'child_process';
import { hideSearchWindow } from './window-manager';

/**
 * Use Win32 keybd_event via P/Invoke for reliable Ctrl+V simulation.
 * SendKeys is unreliable with modern apps — keybd_event works universally.
 */
const PS_SCRIPT = `
Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;
public class KeySender {
    [DllImport("user32.dll", SetLastError = true)]
    static extern void keybd_event(byte bVk, byte bScan, uint dwFlags, UIntPtr dwExtraInfo);

    const byte VK_CONTROL = 0x11;
    const byte VK_V = 0x56;
    const uint KEYEVENTF_KEYUP = 0x0002;

    public static void CtrlV() {
        keybd_event(VK_CONTROL, 0, 0, UIntPtr.Zero);
        keybd_event(VK_V, 0, 0, UIntPtr.Zero);
        keybd_event(VK_V, 0, KEYEVENTF_KEYUP, UIntPtr.Zero);
        keybd_event(VK_CONTROL, 0, KEYEVENTF_KEYUP, UIntPtr.Zero);
    }
}
"@
[KeySender]::CtrlV()
`;

let warmProcess: ChildProcess | null = null;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Pre-warm PowerShell and compile the keybd_event type so the first
 * paste isn't slow.
 */
export function warmUpPowerShell(): void {
  try {
    warmProcess = execFile(
      'powershell.exe',
      ['-NoProfile', '-Command', PS_SCRIPT],
      () => {
        warmProcess = null;
      }
    );
  } catch {
    // Non-critical
  }
}

/**
 * Paste the given text into the previously-focused application.
 *
 * 1. Write text to clipboard
 * 2. Hide the search popup (returns OS focus to previous app)
 * 3. Wait for focus transfer
 * 4. Simulate Ctrl+V via Win32 keybd_event
 */
export async function pasteText(text: string): Promise<void> {
  clipboard.writeText(text);
  hideSearchWindow();

  // Wait for the OS to transfer focus back to the previous application
  await sleep(250);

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
