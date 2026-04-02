# Privacy Policy for QuickFill

**Last updated:** April 2, 2026

## Overview

QuickFill is a Chrome browser extension that helps users save and quickly copy or fill commonly used text — such as email addresses, profile links, and phone numbers — into web forms. This privacy policy explains how the extension handles user data.

---

## Data We Collect

QuickFill does **not** collect, transmit, or share any personal data with any server, third party, or external service.

The only data the extension stores are the entries you explicitly save yourself (labels and values such as your email or profile URLs). This data is stored exclusively using Chrome's built-in `chrome.storage.sync` API, which means it is saved locally in your browser and optionally synced across your own Chrome profiles via your Google account — the same way Chrome saves bookmarks and settings.

---

## Data We Do Not Collect

QuickFill does not collect or access:

- Browsing history or visited URLs
- Keystrokes or form input outside of what you explicitly save
- Cookies or authentication tokens
- Any analytics, usage metrics, or crash reports
- Any information about the pages you visit

---

## Permissions Used

QuickFill requests only the permissions necessary for its core features:

| Permission       | Why it is needed                                                      |
| ---------------- | --------------------------------------------------------------------- |
| `storage`        | To save and retrieve your entries locally via Chrome Sync             |
| `clipboardWrite` | To copy an entry to your clipboard when you click Copy                |
| `activeTab`      | To identify the current tab when filling a form field                 |
| `scripting`      | To inject the selected value into the focused input field on the page |

None of these permissions are used to access, monitor, or transmit any data outside your browser.

---

## Third-Party Services

QuickFill does not use any third-party analytics tools, advertising networks, or external APIs. No data ever leaves your browser.

---

## Data Retention and Deletion

Your saved entries remain in Chrome's sync storage until you:

- Delete them manually within the extension, or
- Uninstall QuickFill entirely

Uninstalling the extension removes all locally stored data.

---

## Changes to This Policy

If this policy is updated, the revised version will be published at this same URL with an updated date at the top.

---

## Contact

For any questions or concerns regarding this privacy policy, please reach out:

**Email:** ashik.srkr95@@gmail.com  
**GitHub:** [https://github.com/ahs1995]

```

---
```
