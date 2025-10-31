(async function initPrivacyScribe() {
  try {
    const moduleUrl = chrome.runtime.getURL('content/injected-ui.js');
    const { mountPrivacyScribeUI } = await import(moduleUrl);
    const controller = await mountPrivacyScribeUI();

    chrome.runtime.onMessage.addListener((message) => {
      if (message?.type === 'PRIVACYSCRIBE_CONTEXT_ACTION') {
        controller.handleToolbarAction(message.payload.action);
      } else if (message?.type === 'PRIVACYSCRIBE_NETWORK_ALERT') {
        controller.handleNetworkAlert(message.payload);
      }
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && window.__privacyscribeController?.toolbar?.isVisible) {
        window.__privacyscribeController.toolbar.hide();
      }
    });
  } catch (error) {
    console.error('Failed to initialize PrivacyScribe', error);
  }
})();
