import { Tray, Menu, app, nativeImage, NativeImage } from 'electron';
import * as path from 'path';
import { showSearchWindow, createSettingsWindow } from './window-manager';

let tray: Tray | null = null;

export function createTray(): Tray {
  const iconPath = path.join(__dirname, '..', '..', 'assets', 'tray-icon.png');

  let icon: NativeImage;
  try {
    icon = nativeImage.createFromPath(iconPath);
    if (icon.isEmpty()) throw new Error('empty');
  } catch {
    icon = nativeImage.createEmpty();
  }

  tray = new Tray(icon);
  tray.setToolTip('PromptPaste');

  const contextMenu = Menu.buildFromTemplate([
    {
      label: 'Search Prompts',
      click: () => showSearchWindow(),
    },
    {
      label: 'Settings',
      click: () => createSettingsWindow(),
    },
    { type: 'separator' },
    {
      label: 'Quit',
      click: () => {
        app.quit();
      },
    },
  ]);

  tray.setContextMenu(contextMenu);

  tray.on('double-click', () => {
    showSearchWindow();
  });

  return tray;
}

export function getTray(): Tray | null {
  return tray;
}
