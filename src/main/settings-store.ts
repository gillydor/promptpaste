import Store from 'electron-store';
import { AppSettings } from '../shared/types';

const store = new Store<AppSettings>({
  defaults: {
    promptsFolder: '',
    autoStart: false,
    favourites: [],
  },
});

export function getSettings(): AppSettings {
  return {
    promptsFolder: store.get('promptsFolder'),
    autoStart: store.get('autoStart'),
    favourites: store.get('favourites'),
  };
}

export function setPromptsFolder(folder: string): void {
  store.set('promptsFolder', folder);
}

export function setAutoStart(enabled: boolean): void {
  store.set('autoStart', enabled);
}

export function getFavourites(): string[] {
  return store.get('favourites');
}

export function toggleFavourite(title: string): string[] {
  const favs = store.get('favourites');
  const index = favs.indexOf(title);
  if (index >= 0) {
    favs.splice(index, 1);
  } else {
    favs.push(title);
  }
  store.set('favourites', favs);
  return favs;
}

export default store;
