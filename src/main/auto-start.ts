import { app } from 'electron';

export function setAutoStart(enabled: boolean): void {
  app.setLoginItemSettings({
    openAtLogin: enabled,
    path: process.execPath,
  });
}

export function getAutoStartEnabled(): boolean {
  return app.getLoginItemSettings().openAtLogin;
}
