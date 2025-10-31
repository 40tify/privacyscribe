const TOOLBAR_BUTTONS = [
  { id: 'write', label: '✏️ Write', action: 'prompt-generate' },
  { id: 'rewrite', label: '🔄 Rewrite', action: 'rewrite-formal' },
  { id: 'check', label: '✓ Check', action: 'grammar-check' },
  { id: 'translate', label: '🌐 Translate', action: 'translate' },
  { id: 'summarize', label: '📝 Summarize', action: 'summarize' }
];

export class PrivacyScribeToolbar {
  constructor({ onAction, accessibility = {} }) {
    this.onAction = onAction;
    this.accessibility = accessibility;
    this.isVisible = false;

    this.root = document.createElement('div');
    this.root.className = 'privacyscribe-root';
    this.toolbar = document.createElement('div');
    this.toolbar.className = 'privacyscribe-toolbar';
    this.toolbar.setAttribute('role', 'toolbar');
    this.toolbar.setAttribute('aria-label', 'PrivacyScribe actions');

    TOOLBAR_BUTTONS.forEach(({ id, label, action }) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.buttonId = id;
      button.dataset.action = action;
      button.textContent = label;
      button.addEventListener('click', () => this.handleClick(action));
      this.toolbar.appendChild(button);
    });

    this.root.appendChild(this.toolbar);
    this.applyAccessibility(accessibility);
  }

  mount(container = document.body) {
    container.appendChild(this.root);
  }

  destroy() {
    this.root.remove();
  }

  updatePosition(clientRect) {
    if (!clientRect) {
      this.hide();
      return;
    }

    const offset = 12;
    this.root.style.top = `${clientRect.bottom + offset}px`;
    this.root.style.left = `${clientRect.left}px`;
    this.show();
  }

  show() {
    this.toolbar.dataset.visible = 'true';
    this.isVisible = true;
  }

  hide() {
    this.toolbar.dataset.visible = 'false';
    this.isVisible = false;
  }

  focusFirstButton() {
    const firstButton = this.toolbar.querySelector('button');
    if (firstButton) {
      firstButton.focus();
    }
  }

  handleClick(action) {
    if (typeof this.onAction === 'function') {
      this.onAction(action);
    }
  }

  applyAvailability(availability) {
    const buttonMap = this.toolbar.querySelectorAll('button');
    buttonMap.forEach((button) => {
      const action = button.dataset.action;
      const key = mapActionToFeature(action);
      if (key && availability[key] === false) {
        button.disabled = true;
        button.title = 'Not available on this device';
      } else {
        button.disabled = false;
        button.title = '';
      }
    });
  }

  applyAccessibility({ highContrast = false } = {}) {
    this.root.dataset.highContrast = highContrast ? 'true' : 'false';
  }
}

function mapActionToFeature(action) {
  switch (action) {
    case 'prompt-generate':
      return 'prompt';
    case 'rewrite-formal':
      return 'rewriter';
    case 'grammar-check':
      return 'proofreader';
    case 'translate':
      return 'translator';
    case 'summarize':
      return 'summarizer';
    default:
      return null;
  }
}
