# BraveOS — Permissions Policy

BraveOS follows a strict **least-privilege, opt-in** Manifest V3 permission model.

---

## 1. Baseline Permissions (Installed by Default)

| Permission / Manifest Key | Purpose | Phase |
| :--- | :--- | :--- |
| `storage` | Persist local user settings, workspace profiles, widget layouts, shortcuts, notes, tasks, and theme preferences via `chrome.storage.local`. | Phase 0 |
| `chrome_url_overrides.newtab` | Render BraveOS Home (`newtab.html`) as the browser New Tab page. | Phase 0 |

---

## 2. Optional Permissions (Requested Only on Feature Opt-In)

These permissions are declared in `optional_permissions` / `optional_host_permissions` as needed when their corresponding modules are built, and are **never** requested silently on install:

| Permission | Feature | User Explanation Shown Before Prompt | Target Phase |
| :--- | :--- | :--- | :--- |
| `tabs` | Live open tab search, duplicate detection, and window session capture/restore. | "Allow BraveOS to read your open tab titles and URLs to search tabs, detect duplicates, and save sessions locally." | Phase 2 / 3 |
| `tabGroups` | Group related tabs using Brave's native tab groups. | "Allow BraveOS to organize tabs into native browser tab groups." | Phase 3 |
| `bookmarks` | Display and search browser bookmarks inside BraveOS Home and Command Palette. | "Allow BraveOS to read your bookmarks locally for quick access." | Phase 2 / 3 |
| `history` | Display recently visited sites widget when enabled. | "Allow BraveOS to read recent browsing history locally for the Recent Activity widget." | Phase 2 / 3 |
| `alarms` | Reliable Pomodoro timer and focus reminders across service worker suspension. | "Allow BraveOS to schedule local alarms for your focus timer." | Phase 4 |
| `scripting` | Apply user-authored CSS rules and presets to chosen sites. | "Allow BraveOS to inject your custom stylesheet into the specific site you enabled." | v1.0 |
| `optional_host_permissions` (`https://*/*`, `http://*/*`) | Scope website customization strictly to the exact domain chosen by the user at runtime via `chrome.permissions.request`. | Requested individually per domain; `<all_urls>` / `host_permissions` is never requested at install. | v1.0 |

---

## 3. Protected & Disallowed Targets

BraveOS never attempts to access or customize:
- `brave://*` or `chrome://*` internal pages
- `chrome-extension://*` pages of other extensions
- Browser Web Store pages
- Incognito/private data unless explicitly authorized by the user in Brave's extension settings.
