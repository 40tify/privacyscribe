import { PrivacyScribeToolbar } from '../ui/toolbar.js';
import { PrivacyIndicator } from '../ui/privacy-indicator.js';
import { checkAPIs, onAvailabilityChange } from '../utils/feature-detection.js';
import { getSelectedText, replaceSelection, getActiveEditable, normalizeWhitespace } from '../utils/text-processing.js';

export class PrivacyScribeUIController {
  constructor() {
    this.toolbar = new PrivacyScribeToolbar({
      onAction: this.handleToolbarAction.bind(this)
    });
    this.privacyIndicator = new PrivacyIndicator();
    this.activeSelection = '';
    this.isProcessing = false;
    this.highContrastMatcher = window.matchMedia?.('(prefers-contrast: more)') ?? null;
    this.networkAlertTimer = null;
  }

  async init() {
    this.toolbar.mount();
    this.privacyIndicator.mount();
    this.applyAccessibility();
    await this.syncAvailability();
    this.registerListeners();
  }

  destroy() {
    document.removeEventListener('mouseup', this.handleSelectionChange);
    document.removeEventListener('keyup', this.handleSelectionChange);
    document.removeEventListener('selectionchange', this.handleSelectionChange);
    if (this.cleanContrastListener) {
      this.cleanContrastListener();
    }
    clearTimeout(this.networkAlertTimer);
    this.toolbar.destroy();
    this.privacyIndicator.destroy();
  }

  registerListeners() {
    this.handleSelectionChange = this.updateSelection.bind(this);
    document.addEventListener('mouseup', this.handleSelectionChange);
    document.addEventListener('keyup', this.handleSelectionChange);
    document.addEventListener('selectionchange', this.handleSelectionChange);

    if (this.highContrastMatcher) {
      const updateContrast = () => this.applyAccessibility();
      this.highContrastMatcher.addEventListener('change', updateContrast);
      this.cleanContrastListener = () => this.highContrastMatcher.removeEventListener('change', updateContrast);
    }

    onAvailabilityChange((availability) => {
      this.toolbar.applyAvailability(availability);
    });
  }

  async syncAvailability() {
    const availability = await checkAPIs();
    this.toolbar.applyAvailability(availability);
  }

  updateSelection() {
    const text = normalizeWhitespace(getSelectedText());
    this.activeSelection = text;

    if (!text) {
      this.toolbar.hide();
      return;
    }

    const range = window.getSelection()?.getRangeAt(0);
    if (!range) {
      this.toolbar.hide();
      return;
    }

    const rect = range.getBoundingClientRect();
    this.toolbar.updatePosition(rect);
  }

  async handleToolbarAction(action) {
    if (this.isProcessing) {
      return;
    }

    const text = this.activeSelection || normalizeWhitespace(getSelectedText());
    if (!text) {
      return;
    }

    this.isProcessing = true;
    this.toolbar.hide();
    this.privacyIndicator.setStatus({ connected: true, message: 'Processing…' });

    try {
      const metadata = await this.loadSettings();
      metadata.stream = Boolean(metadata.enableStreaming);
      const response = await chrome.runtime.sendMessage({
        type: 'PRIVACYSCRIBE_ACTION',
        payload: {
          action,
          text,
          metadata
        }
      });

      if (!response?.success) {
        throw new Error(response?.error || 'Unknown error');
      }

      if (response.output) {
        this.applyResult(response.output);
      }
    } catch (error) {
      console.error('PrivacyScribe action failed', error);
      this.privacyIndicator.setStatus({ connected: false, message: 'Feature unavailable' });
    } finally {
      this.isProcessing = false;
      this.toolbar.hide();
      this.privacyIndicator.setStatus({ connected: true, message: 'Processing locally' });
    }
  }

  applyResult(text) {
    const selection = window.getSelection();
    if (selection && selection.toString()) {
      replaceSelection(selection, text);
      return;
    }

    const editable = getActiveEditable();
    if (editable && 'selectionStart' in editable) {
      const { selectionStart, selectionEnd, value } = editable;
      editable.value = `${value.slice(0, selectionStart)}${text}${value.slice(selectionEnd)}`;
      editable.dispatchEvent(new Event('input', { bubbles: true }));
    }
  }

  async loadSettings() {
    const response = await chrome.runtime.sendMessage({ type: 'PRIVACYSCRIBE_GET_SETTINGS' });
    if (!response?.success) {
      return {};
    }
    const settings = response.settings || {};
    if (settings.activeTemplateKey && !settings.templateKey) {
      settings.templateKey = settings.activeTemplateKey;
    }
    return settings;
  }

  applyAccessibility() {
    const highContrast = this.highContrastMatcher?.matches ?? false;
    this.toolbar.applyAccessibility({ highContrast });
  }

  handleNetworkAlert(payload) {
    const normalizedUrl = payload?.url || 'external connection';
    this.privacyIndicator.setStatus({ connected: false, message: `Blocked: ${normalizedUrl}` });
    clearTimeout(this.networkAlertTimer);
    this.networkAlertTimer = setTimeout(() => {
      this.privacyIndicator.setStatus({ connected: true, message: 'Processing locally' });
    }, 4000);
  }
}

export async function mountPrivacyScribeUI() {
  if (window.__privacyscribeController) {
    return window.__privacyscribeController;
  }
  const controller = new PrivacyScribeUIController();
  window.__privacyscribeController = controller;
  await controller.init();
  return controller;
}
