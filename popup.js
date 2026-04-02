// ── Constants ──────────────────────────────────────────────────────────
const CATEGORIES = ["All", "Personal", "Work", "Social", "Other"];
const CAT_COLORS = {
  Personal: "#818cf8",
  Work: "#fb923c",
  Social: "#38bdf8",
  Other: "#a78bfa",
};
const MAX_SHORTCUTS = 5;

// ── State ──────────────────────────────────────────────────────────────
let allItems = [];
let activeCategory = "All";
let editingId = null;

// ── DOM ────────────────────────────────────────────────────────────────
const addBtn = document.getElementById("addBtn");
const addForm = document.getElementById("addForm");
const cancelBtn = document.getElementById("cancelBtn");
const saveBtn = document.getElementById("saveBtn");
const newLabel = document.getElementById("newLabel");
const newValue = document.getElementById("newValue");
const newCategory = document.getElementById("newCategory");
const searchInput = document.getElementById("searchInput");
const itemsList = document.getElementById("itemsList");
const emptyState = document.getElementById("emptyState");
const searchWrap = document.getElementById("searchWrap");
const tabsEl = document.getElementById("tabs");
const modalOverlay = document.getElementById("modalOverlay");
const modalClose = document.getElementById("modalClose");
const modalCancelBtn = document.getElementById("modalCancelBtn");
const modalSaveBtn = document.getElementById("modalSaveBtn");
const editLabel = document.getElementById("editLabel");
const editValue = document.getElementById("editValue");
const editCategory = document.getElementById("editCategory");
const toast = document.getElementById("toast");
const shortcutsInfoBtn = document.getElementById("shortcutsInfoBtn");
const shortcutsPanel = document.getElementById("shortcutsPanel");
const shortcutsGrid = document.getElementById("shortcutsGrid");

// ── Storage ────────────────────────────────────────────────────────────
function loadItems(callback) {
  if (typeof chrome !== "undefined" && chrome.storage) {
    chrome.storage.sync.get(
      ["quickfill_items", "quickfill_active_category"],
      (result) => {
        activeCategory = result.quickfill_active_category || "All";
        callback(result.quickfill_items || []);
      },
    );
  } else {
    const stored = localStorage.getItem("quickfill_items");
    activeCategory = localStorage.getItem("quickfill_active_category") || "All";
    callback(stored ? JSON.parse(stored) : []);
  }
}

function persistItems(items, callback) {
  if (typeof chrome !== "undefined" && chrome.storage) {
    chrome.storage.sync.set(
      {
        quickfill_items: items,
        quickfill_active_category: activeCategory,
      },
      callback,
    );
  } else {
    localStorage.setItem("quickfill_items", JSON.stringify(items));
    localStorage.setItem("quickfill_active_category", activeCategory);
    if (callback) callback();
  }
}

// ── Tabs ───────────────────────────────────────────────────────────────
function renderTabs() {
  tabsEl.innerHTML = "";
  CATEGORIES.forEach((cat) => {
    const count =
      cat === "All"
        ? allItems.length
        : allItems.filter((i) => i.category === cat).length;

    const btn = document.createElement("button");
    btn.className = "tab" + (cat === activeCategory ? " active" : "");
    btn.dataset.cat = cat;

    let dotHtml = "";
    if (cat !== "All") {
      dotHtml = `<span class="tab-dot" style="background:${CAT_COLORS[cat]}"></span>`;
    }

    btn.innerHTML = `${dotHtml}${cat}<span class="tab-count">${count}</span>`;
    btn.addEventListener("click", () => {
      activeCategory = cat;
      persistItems(allItems);
      renderTabs();
      renderItems(searchInput.value);
      updateShortcutsPanel();
    });
    tabsEl.appendChild(btn);
  });
}

// ── Render Items ───────────────────────────────────────────────────────
function getFilteredItems(filter = "") {
  const query = filter.trim().toLowerCase();
  let items =
    activeCategory === "All"
      ? allItems
      : allItems.filter((i) => i.category === activeCategory);
  if (query) {
    items = items.filter(
      (i) =>
        i.label.toLowerCase().includes(query) ||
        i.value.toLowerCase().includes(query),
    );
  }
  return items;
}

function renderItems(filter = "") {
  const filtered = getFilteredItems(filter);
  itemsList.innerHTML = "";

  const hasAny = allItems.length > 0;
  searchWrap.style.display = hasAny ? "flex" : "none";

  if (filtered.length === 0) {
    emptyState.classList.add("visible");
    return;
  }
  emptyState.classList.remove("visible");

  filtered.forEach((item, idx) => {
    const card = document.createElement("div");
    card.className = "item-card";
    card.dataset.id = item.id;

    const shortcutNum = idx < MAX_SHORTCUTS ? idx + 1 : "";
    const color = CAT_COLORS[item.category] || CAT_COLORS.Other;
    const labelColor = `color:${color}`;

    card.innerHTML = `
      <span class="item-index" title="${shortcutNum ? `Ctrl+Shift+${shortcutNum}` : ""}">${shortcutNum || "·"}</span>
      <div class="cat-stripe" style="background:${color}"></div>
      <div class="item-main">
        <div class="item-label" style="${labelColor}">${escHtml(item.label)}</div>
        <div class="item-value" title="${escHtml(item.value)}">${escHtml(item.value)}</div>
      </div>
      <div class="item-actions">
        <button class="icon-btn fill-btn"  title="Fill focused field on page">${iconFill()}</button>
        <button class="icon-btn share-btn" title="Share">${iconShare()}</button>
        <button class="icon-btn edit-btn"  title="Edit">${iconEdit()}</button>
        <button class="icon-btn copy-btn"  title="Copy">${iconCopy()}</button>
        <button class="icon-btn delete-btn" title="Delete">${iconTrash()}</button>
      </div>
    `;

    card.querySelector(".copy-btn").addEventListener("click", () => {
      copyText(item.value, card.querySelector(".copy-btn"));
    });
    card.querySelector(".fill-btn").addEventListener("click", () => {
      fillField(item.value, card.querySelector(".fill-btn"));
    });
    card
      .querySelector(".share-btn")
      .addEventListener("click", () => shareItem(item));
    card
      .querySelector(".edit-btn")
      .addEventListener("click", () => openEditModal(item));
    card
      .querySelector(".delete-btn")
      .addEventListener("click", () => deleteItem(item.id));

    itemsList.appendChild(card);
  });
}

// ── Copy ───────────────────────────────────────────────────────────────
function copyText(text, btn) {
  navigator.clipboard
    .writeText(text)
    .then(() => {
      if (btn) flashBtn(btn, iconCheck(), "copied");
      showToast("Copied!");
    })
    .catch(() => {
      const el = document.createElement("textarea");
      el.value = text;
      document.body.appendChild(el);
      el.select();
      document.execCommand("copy");
      document.body.removeChild(el);
      showToast("Copied!");
    });
}

// ── Fill Field ─────────────────────────────────────────────────────────
function fillField(value, btn) {
  if (typeof chrome === "undefined" || !chrome.tabs) {
    showToast("Fill only works in Chrome extension", true);
    return;
  }
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    if (!tabs[0]) {
      showToast("No active tab found", true);
      return;
    }
    chrome.scripting
      .executeScript({
        target: { tabId: tabs[0].id },
        func: (textToFill) => {
          let target = document.activeElement;
          const isEditable = (el) =>
            el &&
            (el.tagName === "INPUT" ||
              el.tagName === "TEXTAREA" ||
              el.isContentEditable);
          if (!isEditable(target)) {
            const inputs = Array.from(
              document.querySelectorAll(
                "input:not([type=hidden]):not([type=submit]):not([type=button]):not([type=checkbox]):not([type=radio]), textarea",
              ),
            ).filter((el) => {
              const r = el.getBoundingClientRect();
              return r.width > 0 && r.height > 0;
            });
            target = inputs[0] || null;
          }
          if (!target)
            return {
              success: false,
              reason: "No input field found on this page.",
            };
          if (target.isContentEditable) {
            target.focus();
            document.execCommand("insertText", false, textToFill);
          } else {
            target.focus();
            const nativeSetter =
              Object.getOwnPropertyDescriptor(
                window.HTMLInputElement.prototype,
                "value",
              ) ||
              Object.getOwnPropertyDescriptor(
                window.HTMLTextAreaElement.prototype,
                "value",
              );
            if (nativeSetter && nativeSetter.set) {
              nativeSetter.set.call(target, textToFill);
            } else {
              target.value = textToFill;
            }
            target.dispatchEvent(new Event("input", { bubbles: true }));
            target.dispatchEvent(new Event("change", { bubbles: true }));
          }
          const origOutline = target.style.outline;
          target.style.outline = "2px solid #6ee7b7";
          setTimeout(() => {
            target.style.outline = origOutline;
          }, 800);
          return { success: true };
        },
        args: [value],
      })
      .then((results) => {
        const response = results?.[0]?.result;
        if (response && response.success) {
          if (btn) flashBtn(btn, iconCheck(), "copied");
          showToast("Field filled!");
          setTimeout(() => window.close(), 600);
        } else {
          showToast(response?.reason || "No input field found", true);
        }
      })
      .catch(() => {
        showToast("Cannot fill on this page", true);
      });
  });
}

// ── Share ──────────────────────────────────────────────────────────────
function shareItem(item) {
  if (navigator.share) {
    navigator.share({ title: item.label, text: item.value }).catch(() => {});
  } else {
    copyText(item.value, null);
    showToast(`Copied "${item.label}" to clipboard`);
  }
}

// ── Add ────────────────────────────────────────────────────────────────
function toggleAddForm(show) {
  if (show) {
    addForm.classList.add("visible");
    // Pre-select active category in dropdown
    if (activeCategory !== "All") newCategory.value = activeCategory;
    newLabel.focus();
  } else {
    addForm.classList.remove("visible");
    newLabel.value = "";
    newValue.value = "";
  }
}

addBtn.addEventListener("click", () => {
  toggleAddForm(!addForm.classList.contains("visible"));
  if (shortcutsPanel.classList.contains("visible")) {
    shortcutsPanel.classList.remove("visible");
    shortcutsInfoBtn.classList.remove("active");
  }
});
cancelBtn.addEventListener("click", () => toggleAddForm(false));

saveBtn.addEventListener("click", () => {
  const label = newLabel.value.trim();
  const value = newValue.value.trim();
  const category = newCategory.value;
  if (!label || !value) {
    showToast("Both fields are required", true);
    return;
  }
  allItems.push({ id: Date.now(), label, value, category });
  persistItems(allItems, () => {
    renderTabs();
    renderItems(searchInput.value);
    updateShortcutsPanel();
    toggleAddForm(false);
    showToast("Entry saved");
  });
});
newValue.addEventListener("keydown", (e) => {
  if (e.key === "Enter") saveBtn.click();
});

// ── Delete ─────────────────────────────────────────────────────────────
function deleteItem(id) {
  allItems = allItems.filter((i) => i.id !== id);
  persistItems(allItems, () => {
    renderTabs();
    renderItems(searchInput.value);
    updateShortcutsPanel();
    showToast("Entry deleted");
  });
}

// ── Edit Modal ─────────────────────────────────────────────────────────
function openEditModal(item) {
  editingId = item.id;
  editLabel.value = item.label;
  editValue.value = item.value;
  editCategory.value = item.category || "Personal";
  modalOverlay.classList.add("visible");
  editLabel.focus();
}
function closeModal() {
  modalOverlay.classList.remove("visible");
  editingId = null;
}

modalClose.addEventListener("click", closeModal);
modalCancelBtn.addEventListener("click", closeModal);
modalOverlay.addEventListener("click", (e) => {
  if (e.target === modalOverlay) closeModal();
});

modalSaveBtn.addEventListener("click", () => {
  const label = editLabel.value.trim();
  const value = editValue.value.trim();
  const category = editCategory.value;
  if (!label || !value) {
    showToast("Both fields are required", true);
    return;
  }
  allItems = allItems.map((i) =>
    i.id === editingId ? { ...i, label, value, category } : i,
  );
  persistItems(allItems, () => {
    renderTabs();
    renderItems(searchInput.value);
    updateShortcutsPanel();
    closeModal();
    showToast("Entry updated");
  });
});
editValue.addEventListener("keydown", (e) => {
  if (e.key === "Enter") modalSaveBtn.click();
});

// ── Search ─────────────────────────────────────────────────────────────
searchInput.addEventListener("input", () => renderItems(searchInput.value));

// ── Shortcuts Panel ────────────────────────────────────────────────────
shortcutsInfoBtn.addEventListener("click", () => {
  const open = shortcutsPanel.classList.toggle("visible");
  shortcutsInfoBtn.classList.toggle("active", open);
  if (open) {
    updateShortcutsPanel();
    if (addForm.classList.contains("visible")) toggleAddForm(false);
  }
});

function updateShortcutsPanel() {
  const items = getFilteredItems();
  shortcutsGrid.innerHTML = "";

  if (items.length === 0) {
    shortcutsGrid.innerHTML = `<p style="font-size:12px;color:var(--text-dim)">No entries in this category.</p>`;
    return;
  }

  const show = items.slice(0, MAX_SHORTCUTS);
  show.forEach((item, idx) => {
    const row = document.createElement("div");
    row.className = "shortcut-row";
    row.innerHTML = `
      <span class="shortcut-label"><span class="entry-name">${escHtml(item.label)}</span> — ${escHtml(item.value.length > 28 ? item.value.slice(0, 28) + "…" : item.value)}</span>
      <div class="shortcut-keys">
        <span class="kbd">Ctrl</span>
        <span class="kbd">⇧</span>
        <span class="kbd">${idx + 1}</span>
      </div>
    `;
    shortcutsGrid.appendChild(row);
  });

  if (items.length > MAX_SHORTCUTS) {
    const note = document.createElement("p");
    note.style.cssText = "font-size:11px;color:var(--text-dim);margin-top:2px";
    note.textContent = `Shortcuts cover the first ${MAX_SHORTCUTS} entries.`;
    shortcutsGrid.appendChild(note);
  }
}

// ── Helpers ────────────────────────────────────────────────────────────
function flashBtn(btn, newIcon, cls) {
  btn.innerHTML = newIcon;
  btn.classList.add(cls);
  setTimeout(() => {
    btn.innerHTML = iconCopy();
    btn.classList.remove(cls);
  }, 1500);
}

let toastTimer;
function showToast(msg, isError = false) {
  toast.textContent = msg;
  toast.classList.toggle("error", isError);
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 2000);
}

function escHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// ── Icons ──────────────────────────────────────────────────────────────
function iconCopy() {
  return `<svg width="13" height="13" viewBox="0 0 13 13" fill="none">
    <rect x="4" y="4" width="8" height="8" rx="1.5" stroke="currentColor" stroke-width="1.4"/>
    <path d="M2.5 9H2a1 1 0 01-1-1V2a1 1 0 011-1h6a1 1 0 011 1v1.5" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>
  </svg>`;
}
function iconCheck() {
  return `<svg width="13" height="13" viewBox="0 0 13 13" fill="none">
    <path d="M2 6.5l3.5 3.5L11 3" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
  </svg>`;
}
function iconEdit() {
  return `<svg width="13" height="13" viewBox="0 0 13 13" fill="none">
    <path d="M9 1.5l2.5 2.5-7 7H2v-2.5l7-7z" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/>
  </svg>`;
}
function iconTrash() {
  return `<svg width="13" height="13" viewBox="0 0 13 13" fill="none">
    <path d="M1.5 3.5h10M4 3.5V2.5a.5.5 0 01.5-.5h4a.5.5 0 01.5.5v1M5 6v4M8 6v4M2.5 3.5l.8 7a.5.5 0 00.5.5h5.4a.5.5 0 00.5-.5l.8-7" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>
  </svg>`;
}
function iconShare() {
  return `<svg width="13" height="13" viewBox="0 0 13 13" fill="none">
    <circle cx="10" cy="2.5" r="1.5" stroke="currentColor" stroke-width="1.3"/>
    <circle cx="10" cy="10.5" r="1.5" stroke="currentColor" stroke-width="1.3"/>
    <circle cx="3" cy="6.5" r="1.5" stroke="currentColor" stroke-width="1.3"/>
    <path d="M4.5 5.5l4-2M4.5 7.5l4 2" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/>
  </svg>`;
}
function iconFill() {
  return `<svg width="13" height="13" viewBox="0 0 13 13" fill="none">
    <rect x="1" y="3.5" width="11" height="6" rx="1.5" stroke="currentColor" stroke-width="1.3"/>
    <path d="M3 6.5h4" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/>
    <path d="M9.5 5.5v2" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/>
  </svg>`;
}

// ── Init ───────────────────────────────────────────────────────────────
loadItems((items) => {
  allItems = items;
  renderTabs();
  renderItems();
  updateShortcutsPanel();
});
