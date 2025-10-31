export class PrivacyIndicator {
  constructor() {
    this.root = document.createElement('div');
    this.root.className = 'privacyscribe-root';
    this.badge = document.createElement('div');
    this.badge.className = 'privacyscribe-badge';
    this.badge.setAttribute('role', 'status');
    this.badge.setAttribute('aria-live', 'polite');

  this.statusLabel = document.createElement('span');
  this.statusLabel.className = 'privacyscribe-status';
  this.statusLabel.textContent = 'On-Device';

  this.description = document.createElement('span');
  this.description.textContent = 'Processing locally';

  this.badge.appendChild(this.statusLabel);
  this.badge.appendChild(this.description);
    this.root.appendChild(this.badge);
  }

  mount(container = document.body) {
    container.appendChild(this.root);
  }

  destroy() {
    this.root.remove();
  }

  setStatus({ connected = true, message = 'Processing locally' } = {}) {
    if (!connected) {
      this.badge.classList.add('privacyscribe-alert');
      this.statusLabel.textContent = 'Check Connection';
    } else {
      this.badge.classList.remove('privacyscribe-alert');
      this.statusLabel.textContent = 'On-Device';
    }
    this.description.textContent = message;
  }
}
