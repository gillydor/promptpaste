import Store from 'electron-store';
import { AppSettings } from '../shared/types';

const store = new Store<AppSettings>({
  defaults: {
    promptsFolder: '',
    autoStart: false,
  },
});

export function getSettings(): AppSettings {
  return {
    promptsFolder: store.get('promptsFolder'),
    autoStart: store.get('autoStart'),
  };
}

export function setPromptsFolder(folder: string): void {
  store.set('promptsFolder', folder);
}

export function setAutoStart(enabled: boolean): void {
  store.set('autoStart', enabled);
}

export default store;
