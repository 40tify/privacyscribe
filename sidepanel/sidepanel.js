import { healthcareTemplates } from '../templates/healthcare.js';
import { legalTemplates } from '../templates/legal.js';
import { educationTemplates } from '../templates/education.js';

const MODE_COLLECTIONS = {
  general: {},
  healthcare: healthcareTemplates,
  legal: legalTemplates,
  education: educationTemplates
};

const state = {
  professionalMode: 'general',
  tonePreference: 'professional',
  targetLanguage: 'en',
  enableStreaming: true,
  activeTemplateKey: null
};

const DOM = {};

document.addEventListener('DOMContentLoaded', async () => {
  cacheDom();
  bindEvents();
  await hydrateSettings();
  renderModeState();
  renderTemplates();
});

function cacheDom() {
  DOM.modeButtons = document.querySelectorAll('.ps-segmented button');
  DOM.toneSelect = document.getElementById('tone-select');
  DOM.languageSelect = document.getElementById('language-select');
  DOM.templateList = document.getElementById('template-list');
  DOM.streamToggle = document.getElementById('stream-toggle');
  DOM.exportButton = document.getElementById('export-settings');
  DOM.importButton = document.getElementById('import-settings');
  DOM.resetButton = document.getElementById('reset-settings');
}

function bindEvents() {
  DOM.modeButtons.forEach((button) => {
    button.addEventListener('click', () => {
      const mode = button.dataset.mode;
      updateState({ professionalMode: mode, activeTemplateKey: null });
      renderModeState();
      renderTemplates();
      persistSettings();
    });
  });

  DOM.toneSelect.addEventListener('change', () => {
    updateState({ tonePreference: DOM.toneSelect.value });
    persistSettings();
  });

  DOM.languageSelect.addEventListener('change', () => {
    updateState({ targetLanguage: DOM.languageSelect.value });
    persistSettings();
  });

  DOM.streamToggle.addEventListener('change', () => {
    updateState({ enableStreaming: DOM.streamToggle.checked });
    persistSettings();
  });

  DOM.exportButton.addEventListener('click', handleExport);
  DOM.importButton.addEventListener('click', handleImport);
  DOM.resetButton.addEventListener('click', handleReset);
}

async function hydrateSettings() {
  const response = await chrome.runtime.sendMessage({ type: 'PRIVACYSCRIBE_GET_SETTINGS' });
  if (response?.success) {
    updateState(response.settings);
  }

  DOM.toneSelect.value = state.tonePreference;
  DOM.languageSelect.value = state.targetLanguage;
  DOM.streamToggle.checked = state.enableStreaming;
}

function renderModeState() {
  DOM.modeButtons.forEach((button) => {
    const selected = button.dataset.mode === state.professionalMode;
    button.setAttribute('aria-checked', selected ? 'true' : 'false');
  });
}

function renderTemplates() {
  DOM.templateList.innerHTML = '';
  const templates = MODE_COLLECTIONS[state.professionalMode] || {};
  const entries = Object.entries(templates);

  if (entries.length === 0) {
    const message = document.createElement('li');
    message.textContent = 'No templates for this mode yet. Create your own in future updates.';
    DOM.templateList.appendChild(message);
    return;
  }

  entries.forEach(([key, template]) => {
    const item = document.createElement('li');
    const title = document.createElement('h3');
    title.textContent = template.name;

    const description = document.createElement('p');
    description.textContent = template.description;

    const actions = document.createElement('div');
    actions.className = 'ps-template-actions';

    const useButton = document.createElement('button');
    useButton.className = 'ps-secondary';
    const isActive = state.activeTemplateKey === key;
    useButton.textContent = isActive ? 'Active' : 'Set as active';
    useButton.disabled = isActive;
    useButton.addEventListener('click', () => {
      updateState({ activeTemplateKey: key });
      persistSettings();
      renderTemplates();
      sendToast('Template ready. Select text and trigger an action.');
    });

    const previewButton = document.createElement('button');
    previewButton.className = 'ps-secondary';
    previewButton.textContent = 'Show prompt';
    previewButton.addEventListener('click', () => {
      showPrompt(template.prompt);
    });

    actions.appendChild(useButton);
    actions.appendChild(previewButton);

    item.appendChild(title);
    item.appendChild(description);
    item.appendChild(actions);
    DOM.templateList.appendChild(item);
  });
}

async function persistSettings() {
  await chrome.runtime.sendMessage({
    type: 'PRIVACYSCRIBE_UPDATE_SETTINGS',
    settings: { ...state }
  });
}

function updateState(partial) {
  Object.assign(state, partial);
}

function sendToast(message) {
  if (!('Notification' in window)) {
    console.log('[PrivacyScribe]', message);
    return;
  }
  if (Notification.permission === 'granted') {
    new Notification('PrivacyScribe', { body: message, silent: true });
  } else if (Notification.permission !== 'denied') {
    Notification.requestPermission();
  }
}

async function showPrompt(prompt) {
  try {
    await navigator.clipboard.writeText(prompt);
    sendToast('Template prompt copied to clipboard.');
  } catch (error) {
    console.warn('Clipboard copy failed', error);
    alert(prompt);
  }
}

async function handleExport() {
  const response = await chrome.runtime.sendMessage({ type: 'PRIVACYSCRIBE_GET_SETTINGS' });
  if (!response?.success) {
    return;
  }
  const data = JSON.stringify(response.settings, null, 2);
  try {
    await navigator.clipboard.writeText(data);
    sendToast('Settings copied to clipboard. Paste to save backup.');
  } catch (error) {
    console.warn('Clipboard export failed', error);
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'privacyscribe-settings.json';
    anchor.click();
    URL.revokeObjectURL(url);
  }
}

function handleImport() {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = 'application/json';
  input.addEventListener('change', async () => {
    const file = input.files?.[0];
    if (!file) {
      return;
    }
    const text = await file.text();
    try {
      const imported = JSON.parse(text);
      updateState(imported);
      persistSettings();
      renderModeState();
      renderTemplates();
      DOM.toneSelect.value = state.tonePreference;
      DOM.languageSelect.value = state.targetLanguage;
      DOM.streamToggle.checked = state.enableStreaming;
      sendToast('Settings imported.');
    } catch (error) {
      console.error('Failed to import settings', error);
      alert('Invalid settings file.');
    }
  });
  input.click();
}

async function handleReset() {
  updateState({
    professionalMode: 'general',
    tonePreference: 'professional',
    targetLanguage: 'en',
    enableStreaming: true,
    activeTemplateKey: null
  });
  await persistSettings();
  renderModeState();
  renderTemplates();
  DOM.toneSelect.value = state.tonePreference;
  DOM.languageSelect.value = state.targetLanguage;
  DOM.streamToggle.checked = state.enableStreaming;
  sendToast('Defaults restored.');
}
