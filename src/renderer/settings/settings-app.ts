// Settings renderer — plain DOM scripting with no imports.
export {};

const folderPathInput = document.getElementById('folder-path') as HTMLInputElement;
const browseBtn = document.getElementById('browse-btn') as HTMLButtonElement;
const autoStartCheckbox = document.getElementById('auto-start-checkbox') as HTMLInputElement;
const promptCountHint = document.getElementById('prompt-count') as HTMLDivElement;

function updatePromptCount(count: number): void {
  if (count === 0) {
    promptCountHint.textContent = 'No .md files found in this folder';
  } else {
    promptCountHint.textContent = count + ' prompt' + (count === 1 ? '' : 's') + ' loaded';
  }
}

browseBtn.addEventListener('click', async () => {
  const folder = await window.promptPaste.browseFolder();
  if (folder) {
    folderPathInput.value = folder;
    const result = await window.promptPaste.setPromptsFolder(folder);
    updatePromptCount(result.promptCount);
  }
});

autoStartCheckbox.addEventListener('change', () => {
  window.promptPaste.setAutoStart(autoStartCheckbox.checked);
});

window.promptPaste.onSettingsUpdated((data: { promptCount: number }) => {
  updatePromptCount(data.promptCount);
});

async function init(): Promise<void> {
  const settings = await window.promptPaste.getSettings();
  folderPathInput.value = settings.promptsFolder || '';
  autoStartCheckbox.checked = settings.autoStart;
  if (settings.promptsFolder) {
    updatePromptCount(settings.promptCount);
  }
}

init();
