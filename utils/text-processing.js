export function normalizeWhitespace(text) {
  return text.replace(/[ \t]+/g, ' ').replace(/\s+\n/g, '\n').trim();
}

export function clampLength(text, maxLength) {
  if (!maxLength || text.length <= maxLength) {
    return text;
  }
  return `${text.slice(0, maxLength)} …`;
}

export function replaceSelection(selection, newText) {
  if (!selection || selection.rangeCount === 0) {
    return;
  }
  const range = selection.getRangeAt(0);
  range.deleteContents();
  const textNode = document.createTextNode(newText);
  range.insertNode(textNode);
  range.setStartAfter(textNode);
  range.setEndAfter(textNode);
}

export function getActiveEditable() {
  const active = document.activeElement;
  if (!active) {
    return null;
  }
  if (isEditable(active)) {
    return active;
  }
  if (active.shadowRoot) {
    const shadowActive = active.shadowRoot.activeElement;
    if (shadowActive && isEditable(shadowActive)) {
      return shadowActive;
    }
  }
  return null;
}

export function isEditable(element) {
  if (!element) {
    return false;
  }
  const tagName = element.tagName?.toLowerCase();
  return element.isContentEditable || tagName === 'textarea' || (tagName === 'input' && element.type === 'text');
}

export function getSelectedText() {
  const selection = window.getSelection();
  if (selection && selection.toString()) {
    return selection.toString();
  }

  const active = getActiveEditable();
  if (!active) {
    return '';
  }

  if ('selectionStart' in active && 'selectionEnd' in active) {
    return active.value.slice(active.selectionStart, active.selectionEnd);
  }

  return '';
}
