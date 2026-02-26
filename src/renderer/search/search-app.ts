// Search renderer — Fuse.js runs in the main process, accessed via IPC.
// This file is plain DOM scripting with no imports.
export {};

interface PromptEntry {
  title: string;
  body: string;
  filePath: string;
  isFavourite: boolean;
}

const MAX_VISIBLE = 8;

let allPrompts: PromptEntry[] = [];
let filteredPrompts: PromptEntry[] = [];
let selectedIndex = 0;
let lastSelectTime = 0;

const searchInput = document.getElementById('search-input') as HTMLInputElement;
const resultsList = document.getElementById('results-list') as HTMLDivElement;
const emptyState = document.getElementById('empty-state') as HTMLDivElement;

function truncate(text: string, maxLen: number): string {
  if (text.length <= maxLen) return text;
  return text.slice(0, maxLen) + '\u2026';
}

function escapeHtml(text: string): string {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

function renderResults(): void {
  resultsList.innerHTML = '';
  emptyState.style.display = 'none';

  if (allPrompts.length === 0) {
    emptyState.textContent = 'Set your prompts folder in Settings';
    emptyState.style.display = 'block';
    return;
  }

  if (filteredPrompts.length === 0) {
    emptyState.textContent = 'No prompts found';
    emptyState.style.display = 'block';
    return;
  }

  const visible = filteredPrompts.slice(0, MAX_VISIBLE);

  visible.forEach((prompt, index) => {
    const item = document.createElement('div');
    item.className = 'result-item' + (index === selectedIndex ? ' selected' : '');

    const star = document.createElement('button');
    star.className = 'star-btn' + (prompt.isFavourite ? ' starred' : '');
    star.textContent = prompt.isFavourite ? '\u2605' : '\u2606';
    star.title = prompt.isFavourite ? 'Remove from favourites' : 'Add to favourites';
    star.addEventListener('click', (e) => {
      e.stopPropagation();
      toggleFavourite(prompt.title);
    });

    const content = document.createElement('div');
    content.className = 'result-content';
    content.innerHTML =
      '<div class="result-title">' + escapeHtml(prompt.title) + '</div>' +
      '<div class="result-preview">' + escapeHtml(truncate(prompt.body, 80)) + '</div>';

    item.appendChild(star);
    item.appendChild(content);
    item.addEventListener('click', () => selectItem(index));
    resultsList.appendChild(item);
  });

  const selectedEl = resultsList.querySelector('.selected');
  if (selectedEl) {
    selectedEl.scrollIntoView({ block: 'nearest' });
  }
}

async function toggleFavourite(title: string): Promise<void> {
  const updated: PromptEntry[] = await window.promptPaste.toggleFavourite(title);
  allPrompts = updated;
  await applyFilter();
}

async function applyFilter(): Promise<void> {
  const query = searchInput.value.trim();
  filteredPrompts = await window.promptPaste.searchPrompts(query);
  selectedIndex = 0;
  renderResults();
}

function selectItem(index: number): void {
  const now = Date.now();
  if (now - lastSelectTime < 300) return;
  lastSelectTime = now;

  const prompt = filteredPrompts[index];
  if (!prompt) return;

  window.promptPaste.selectPrompt(prompt.body);
}

searchInput.addEventListener('keydown', (e: KeyboardEvent) => {
  const maxIndex = Math.min(filteredPrompts.length, MAX_VISIBLE) - 1;

  switch (e.key) {
    case 'ArrowDown':
      e.preventDefault();
      selectedIndex = Math.min(selectedIndex + 1, maxIndex);
      renderResults();
      break;
    case 'ArrowUp':
      e.preventDefault();
      selectedIndex = Math.max(selectedIndex - 1, 0);
      renderResults();
      break;
    case 'Enter':
      e.preventDefault();
      selectItem(selectedIndex);
      break;
    case 'Escape':
      e.preventDefault();
      window.promptPaste.closeSearch();
      break;
  }
});

searchInput.addEventListener('input', () => {
  applyFilter();
});

async function init(): Promise<void> {
  allPrompts = await window.promptPaste.getPrompts();
  filteredPrompts = [...allPrompts];
  renderResults();
  searchInput.focus();
}

window.promptPaste.onPromptsUpdated((prompts: PromptEntry[]) => {
  allPrompts = prompts;
  applyFilter();
});

window.promptPaste.onFocusSearch(() => {
  searchInput.value = '';
  applyFilter();
  searchInput.focus();
});

init();
