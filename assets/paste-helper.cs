using System;
using System.Runtime.InteropServices;
using System.Threading;

class PasteHelper {
    [DllImport("user32.dll")]
    static extern IntPtr GetForegroundWindow();

    [DllImport("user32.dll")]
    [return: MarshalAs(UnmanagedType.Bool)]
    static extern bool SetForegroundWindow(IntPtr hWnd);

    [DllImport("user32.dll", SetLastError = true)]
    static extern void keybd_event(byte bVk, byte bScan, uint dwFlags, UIntPtr dwExtraInfo);

    [DllImport("user32.dll")]
    static extern bool AttachThreadInput(uint idAttach, uint idAttachTo, bool fAttach);

    [DllImport("user32.dll")]
    static extern uint GetWindowThreadProcessId(IntPtr hWnd, out uint processId);

    [DllImport("kernel32.dll")]
    static extern uint GetCurrentThreadId();

    const byte VK_CONTROL = 0x11;
    const byte VK_V = 0x56;
    const uint KEYEVENTF_KEYUP = 0x0002;

    static void ForceForeground(IntPtr hWnd) {
        uint currentThread = GetCurrentThreadId();
        uint dummy;
        uint targetThread = GetWindowThreadProcessId(hWnd, out dummy);

        if (currentThread != targetThread) {
            AttachThreadInput(currentThread, targetThread, true);
            SetForegroundWindow(hWnd);
            AttachThreadInput(currentThread, targetThread, false);
        } else {
            SetForegroundWindow(hWnd);
        }
    }

    static void Main(string[] args) {
        // No args: print current foreground window handle
        if (args.Length == 0) {
            Console.WriteLine(GetForegroundWindow().ToInt64());
            return;
        }

        // With HWND arg: activate that window and send Ctrl+V
        long hwndLong;
        if (!long.TryParse(args[0], out hwndLong)) return;

        IntPtr targetHwnd = new IntPtr(hwndLong);
        ForceForeground(targetHwnd);
        Thread.Sleep(80);

        keybd_event(VK_CONTROL, 0, 0, UIntPtr.Zero);
        keybd_event(VK_V, 0, 0, UIntPtr.Zero);
        Thread.Sleep(30);
        keybd_event(VK_V, 0, KEYEVENTF_KEYUP, UIntPtr.Zero);
        keybd_event(VK_CONTROL, 0, KEYEVENTF_KEYUP, UIntPtr.Zero);
    }
}
