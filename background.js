// Handles Ctrl+Shift+1..5 keyboard shortcuts
// Copies the Nth entry of the active category (or all items if no category filter)

chrome.commands.onCommand.addListener((command) => {
  const match = command.match(/^copy-entry-(\d+)$/);
  if (!match) return;

  const index = parseInt(match[1], 10) - 1; // 0-based

  chrome.storage.sync.get(['quickfill_items', 'quickfill_active_category'], (result) => {
    let items = result.quickfill_items || [];
    const activeCategory = result.quickfill_active_category || 'All';

    if (activeCategory !== 'All') {
      items = items.filter(i => i.category === activeCategory);
    }

    if (index >= items.length) return;
    const item = items[index];

    // Inject a script into the active tab to copy to clipboard
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (!tabs[0]) return;
      chrome.scripting.executeScript({
        target: { tabId: tabs[0].id },
        func: (text, label) => {
          navigator.clipboard.writeText(text).then(() => {
            // Brief toast on page
            const el = document.createElement('div');
            el.textContent = `QuickFill: "${label}" copied`;
            Object.assign(el.style, {
              position: 'fixed', bottom: '20px', right: '20px',
              background: '#1a1a1f', color: '#6ee7b7',
              border: '1px solid #3a3a46', borderRadius: '8px',
              padding: '8px 14px', fontSize: '13px',
              fontFamily: 'monospace', zIndex: '999999',
              boxShadow: '0 4px 20px rgba(0,0,0,0.4)',
              transition: 'opacity 0.3s ease'
            });
            document.body.appendChild(el);
            setTimeout(() => { el.style.opacity = '0'; }, 1800);
            setTimeout(() => el.remove(), 2200);
          });
        },
        args: [item.value, item.label]
      });
    });
  });
});
