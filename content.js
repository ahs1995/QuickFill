// Listens for fill-field messages from the popup
// When received, injects the value into the currently focused input on the page

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type !== 'QUICKFILL_FILL') return;

  const value = message.value;

  // Try focused element first
  let target = document.activeElement;

  const isEditable = (el) =>
    el && (
      el.tagName === 'INPUT' ||
      el.tagName === 'TEXTAREA' ||
      el.isContentEditable
    );

  // If no focused editable, find the first visible input on the page
  if (!isEditable(target)) {
    const inputs = Array.from(
      document.querySelectorAll('input:not([type=hidden]):not([type=submit]):not([type=button]):not([type=checkbox]):not([type=radio]), textarea')
    ).filter(el => {
      const rect = el.getBoundingClientRect();
      return rect.width > 0 && rect.height > 0;
    });
    target = inputs[0] || null;
  }

  if (!target) {
    sendResponse({ success: false, reason: 'No input field found on this page.' });
    return;
  }

  // Fill the field
  if (target.isContentEditable) {
    target.focus();
    document.execCommand('insertText', false, value);
  } else {
    target.focus();
    // Use native setter to trigger React/Vue reactivity
    const nativeInputValueSetter = Object.getOwnPropertyDescriptor(
      window.HTMLInputElement.prototype, 'value'
    ) || Object.getOwnPropertyDescriptor(
      window.HTMLTextAreaElement.prototype, 'value'
    );
    if (nativeInputValueSetter && nativeInputValueSetter.set) {
      nativeInputValueSetter.set.call(target, value);
    } else {
      target.value = value;
    }
    target.dispatchEvent(new Event('input', { bubbles: true }));
    target.dispatchEvent(new Event('change', { bubbles: true }));
  }

  // Flash the field briefly
  const originalOutline = target.style.outline;
  const originalTransition = target.style.transition;
  target.style.transition = 'outline 0.1s ease';
  target.style.outline = '2px solid #6ee7b7';
  setTimeout(() => {
    target.style.outline = originalOutline;
    target.style.transition = originalTransition;
  }, 800);

  sendResponse({ success: true });
});
