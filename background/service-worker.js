import { createPromptSession } from '../ai/prompt-api.js';
import { expandWithWriter } from '../ai/writer-api.js';
import { rewriteContent } from '../ai/rewriter-api.js';
import { proofreadContent } from '../ai/proofreader-api.js';
import { translateContent, detectLanguage } from '../ai/translator-api.js';
import { summarizeContent } from '../ai/summarizer-api.js';
import { ensureModelsAvailable } from '../utils/feature-detection.js';

const CONTEXT_MENU_IDS = {
  formal: 'privacyscribe-formal',
  simplify: 'privacyscribe-simplify',
  grammar: 'privacyscribe-grammar',
  translate: 'privacyscribe-translate',
  summarize: 'privacyscribe-summarize',
  expand: 'privacyscribe-expand'
};

const CONTEXT_ACTION_MAP = {
  formal: 'rewrite-formal',
  simplify: 'rewrite-simplify',
  grammar: 'grammar-check',
  translate: 'translate',
  summarize: 'summarize',
  expand: 'expand'
};

const DEFAULT_SETTINGS = {
  professionalMode: 'general',
  tonePreference: 'professional',
  targetLanguage: 'en',
  enableStreaming: true,
  activeTemplateKey: null
};

chrome.runtime.onInstalled.addListener(async () => {
  await initializeStorage();
  setupContextMenus();
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (!message || !message.type) {
    return;
  }

  switch (message.type) {
    case 'PRIVACYSCRIBE_ACTION': {
      handleActionRequest(message).then(sendResponse).catch((error) => {
        console.error('PrivacyScribe action failed', error);
        sendResponse({ success: false, error: error.message });
      });
      return true; // Keep message channel open for async response.
    }
    case 'PRIVACYSCRIBE_GET_SETTINGS': {
      chrome.storage.local.get(DEFAULT_SETTINGS, (settings) => {
        sendResponse({ success: true, settings });
      });
      return true;
    }
    case 'PRIVACYSCRIBE_UPDATE_SETTINGS': {
      chrome.storage.local.set(message.settings ?? {}, () => {
        sendResponse({ success: true });
      });
      return true;
    }
    case 'PRIVACYSCRIBE_OPEN_SIDEPANEL': {
      if (sender.tab?.id) {
        chrome.sidePanel.open({ tabId: sender.tab.id }).catch((error) => {
          console.warn('Failed to open side panel', error);
        });
      }
      break;
    }
    default:
      break;
  }
});

chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (!tab?.id) {
    return;
  }

  const action = Object.entries(CONTEXT_MENU_IDS).find(([, id]) => id === info.menuItemId)?.[0];
  if (!action) {
    return;
  }

  chrome.tabs.sendMessage(tab.id, {
    type: 'PRIVACYSCRIBE_CONTEXT_ACTION',
    payload: { action: CONTEXT_ACTION_MAP[action] ?? action }
  });
});

chrome.webRequest.onBeforeRequest.addListener(
  (details) => {
    if (!details.initiator || !details.url) {
      return;
    }
    const extensionOrigin = `chrome-extension://${chrome.runtime.id}`;
    if (!details.initiator.startsWith(extensionOrigin)) {
      return;
    }
    if (details.url.startsWith(extensionOrigin)) {
      return;
    }

    const targetTabIds = [];
    if (typeof details.tabId === 'number' && details.tabId >= 0) {
      targetTabIds.push(details.tabId);
    }

    const notifyTab = (tabId) => {
      chrome.tabs.sendMessage(tabId, {
        type: 'PRIVACYSCRIBE_NETWORK_ALERT',
        payload: {
          url: details.url
        }
      }).catch(() => undefined);
    };

    if (targetTabIds.length) {
      targetTabIds.forEach(notifyTab);
    } else {
      chrome.tabs.query({}, (tabs) => {
        tabs.forEach((tab) => {
          if (tab.id) {
            notifyTab(tab.id);
          }
        });
      });
    }
  },
  { urls: ['<all_urls>'] }
);

async function initializeStorage() {
  return new Promise((resolve) => {
    chrome.storage.local.get(null, (current) => {
      if (chrome.runtime.lastError) {
        console.warn('Storage access failed', chrome.runtime.lastError);
        resolve();
        return;
      }

      if (!current || Object.keys(current).length === 0) {
        chrome.storage.local.set(DEFAULT_SETTINGS, resolve);
      } else {
        resolve();
      }
    });
  });
}

function setupContextMenus() {
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({
      id: CONTEXT_MENU_IDS.formal,
      title: 'Make more formal',
      contexts: ['selection']
    });
    chrome.contextMenus.create({
      id: CONTEXT_MENU_IDS.simplify,
      title: 'Simplify language',
      contexts: ['selection']
    });
    chrome.contextMenus.create({
      id: CONTEXT_MENU_IDS.grammar,
      title: 'Fix grammar',
      contexts: ['selection']
    });
    chrome.contextMenus.create({
      id: CONTEXT_MENU_IDS.translate,
      title: 'Translate selection',
      contexts: ['selection']
    });
    chrome.contextMenus.create({
      id: CONTEXT_MENU_IDS.summarize,
      title: 'Summarize selection',
      contexts: ['selection']
    });
    chrome.contextMenus.create({
      id: CONTEXT_MENU_IDS.expand,
      title: 'Expand with details',
      contexts: ['selection']
    });
  });
}

async function handleActionRequest(message) {
  const { action, text, metadata } = message.payload;
  const context = { ...(metadata || {}) };
  await ensureModelsAvailable(action);

  switch (action) {
    case 'rewrite-formal':
      return rewriteContent(text, { ...context, tone: 'formal' });
    case 'rewrite-simplify':
      return rewriteContent(text, { ...context, tone: 'simplify' });
    case 'grammar-check':
      return proofreadContent(text, context);
    case 'translate': {
      const forcedLanguage = context.targetLanguage || (await detectLanguage(text)).fallback;
      return translateContent(text, forcedLanguage, context);
    }
    case 'summarize':
      return summarizeContent(text, context);
    case 'expand':
      return expandWithWriter(text, context);
    case 'prompt-generate':
      return createPromptSession(text, context);
    default:
      throw new Error(`Unknown action: ${action}`);
  }
}
