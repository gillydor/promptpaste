import { BrowserWindow, screen } from 'electron';
import * as path from 'path';
import { captureTargetWindow } from './paste-service';

let searchWindow: BrowserWindow | null = null;
let settingsWindow: BrowserWindow | null = null;

export function createSearchWindow(): BrowserWindow {
  if (searchWindow && !searchWindow.isDestroyed()) {
    return searchWindow;
  }

  searchWindow = new BrowserWindow({
    width: 600,
    height: 400,
    frame: false,
    transparent: true,
    alwaysOnTop: true,
    skipTaskbar: true,
    type: 'toolbar',
    show: false,
    resizable: false,
    webPreferences: {
      preload: path.join(__dirname, '..', 'preload', 'search-preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  searchWindow.loadFile(
    path.join(__dirname, '..', 'renderer', 'search', 'index.html')
  );

  searchWindow.on('blur', () => {
    if (searchWindow && !searchWindow.isDestroyed()) {
      searchWindow.hide();
    }
  });

  searchWindow.on('closed', () => {
    searchWindow = null;
  });

  return searchWindow;
}

export function getSearchWindow(): BrowserWindow | null {
  return searchWindow && !searchWindow.isDestroyed() ? searchWindow : null;
}

export function showSearchWindow(): void {
  const win = getSearchWindow();
  if (!win) return;

  // Capture the foreground window BEFORE we steal focus
  captureTargetWindow();

  // Centre on the active display
  const cursorPoint = screen.getCursorScreenPoint();
  const activeDisplay = screen.getDisplayNearestPoint(cursorPoint);
  const { x, y, width, height } = activeDisplay.workArea;

  const winBounds = win.getBounds();
  const centreX = Math.round(x + (width - winBounds.width) / 2);
  const centreY = Math.round(y + (height - winBounds.height) / 2);

  win.setPosition(centreX, centreY);
  win.show();
  win.focus();
  win.webContents.send('focus-search');
}

export function hideSearchWindow(): void {
  const win = getSearchWindow();
  if (win && win.isVisible()) {
    win.hide();
  }
}

export function toggleSearchWindow(): void {
  const win = getSearchWindow();
  if (win && win.isVisible()) {
    hideSearchWindow();
  } else {
    showSearchWindow();
  }
}

export function createSettingsWindow(): BrowserWindow {
  if (settingsWindow && !settingsWindow.isDestroyed()) {
    settingsWindow.focus();
    return settingsWindow;
  }

  settingsWindow = new BrowserWindow({
    width: 500,
    height: 420,
    resizable: false,
    minimizable: false,
    maximizable: false,
    title: 'PromptPaste Settings',
    webPreferences: {
      preload: path.join(__dirname, '..', 'preload', 'settings-preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  settingsWindow.setMenuBarVisibility(false);

  settingsWindow.loadFile(
    path.join(__dirname, '..', 'renderer', 'settings', 'index.html')
  );

  settingsWindow.on('closed', () => {
    settingsWindow = null;
  });

  return settingsWindow;
}

export function getSettingsWindow(): BrowserWindow | null {
  return settingsWindow && !settingsWindow.isDestroyed()
    ? settingsWindow
    : null;
}
