# BraveOS — Product Specification

> **Tagline:** Your browser. Reimagined.  
> **Platform:** Brave Browser on Windows (Chromium Manifest V3)  
> **Status:** Active Development — Phase 0 & Phase 1

---

## 1. Product Identity & Disclaimer

BraveOS is an **independent third-party browser extension** built on Chromium Manifest V3 APIs. It is not affiliated with, endorsed by, or an official product of Brave Software, Inc.

BraveOS transforms the Brave New Tab and everyday browsing workflow into a cohesive, minimalist, keyboard-first personal digital environment without compromising Brave's native speed, privacy protections, or security architecture.

### Core Philosophy: Minimalism Without Limitations

- Visually restrained, **premium monochrome** aesthetic.
- Full keyboard and mouse parity for every common operation.
- Modular architecture where every visible control serves a real purpose.
- Local-first storage with zero telemetry, zero remote fonts, and zero cloud lock-in.

---

## 2. Target Modules (v1.0 Scope)

### Module 01 — BraveOS Home (New Tab)
- Overrides the browser New Tab page via `chrome_url_overrides.newtab`.
- **Top bar:** BraveOS wordmark, active workspace profile switcher, command palette trigger, quick theme toggle, and settings access.
- **Hero area:** Time-sensitive greeting, precision clock (12h/24h), current date, and unified central search bar.
- **Workspace area:** Quick website shortcuts (editable, reorderable, profile-scoped) and an extensible, registry-driven widget workspace.
- **Initial Widget Registry:**
  1. Clock & Date (compact/expanded)
  2. Greeting & Status
  3. Quick Bookmarks *(uses sample data in Phase 1 until `bookmarks` permission is wired in Phase 2/3)*
  4. Custom Website Shortcuts
  5. Daily Tasks *(interactive local state in Phase 1; persisted via productivity store in Phase 4)*
  6. Quick Notes *(autosaving plain-text scratchpad)*
  7. Focus Timer *(interactive prototype in Phase 1; timestamp + `chrome.alarms` persistence in Phase 4)*
  8. Saved Sessions *(sample data clearly badged in Phase 1; live `chrome.tabs` capture/restore in Phase 3)*
  9. Recently Visited Websites *(sample data clearly badged in Phase 1; optional `history` permission in Phase 2/3)*
- **Workspace Profiles:** General, Study, Gaming, Development (plus create, rename, duplicate, switch, delete). BraveOS workspace profiles are local dashboard configurations and are distinct from Brave browser user profiles.

### Module 02 — Universal Command Palette
- In-page modal on BraveOS Home (`Ctrl+K` / `/` or top bar trigger).
- Extension-owned fallback palette window/entrypoint (`entrypoints/palette/index.html`) when invoked from external websites via `chrome.commands` or the Action Popup (`entrypoints/popup/index.html`), avoiding intrusive `<all_urls>` content-script injection.
- Grouped results, fuzzy/keyword matching, highlighted query matches, keyboard navigation (`ArrowUp`/`ArrowDown`/`Enter`/`Escape`), recent commands, empty/unavailable/permission-aware states.

### Module 03 — Smart Tab Management (Phase 3)
- Live tab search, visual tab overview, conservative duplicate detection, manual & heuristic native `chrome.tabGroups` support, and named session save/edit/delete/restore/export/import with confirmation for large restorations.
- Honest scope: organizes tabs without claiming fake RAM optimization or forced tab sleeping.

### Module 04 — Custom Search Experience
- Central configuration-driven search router supporting Google, Brave Search, DuckDuckGo, Bing, YouTube, Wikipedia, and GitHub.
- Prefix routing (`yt `, `gh `, `wiki `, `ddg `, `brave `, `bing `, `g `), configurable default provider, optional recent searches (clearable), and external suggestions disabled by default.

### Module 05 — Focus & Productivity (Phase 1 UI / Phase 4 Persistence & Alarms)
- Configurable Pomodoro timer (work, short break, long break, interval) designed around persisted timestamps + `chrome.alarms` so service-worker suspension never breaks timing.
- Profile-scoped daily tasks, autosaving plain-text notes, and focus session reminders. Distraction reminders are clearly distinguished from hard URL blocking.

### Module 06 — Website-Specific Customization (Phase 5)
- Optional per-site permissions + `scripting` permission requested only when a user enables customization for a specific site.
- Per-site CSS editor with syntax validation and strict rejection of `@import` and external `url()` references; safe presets (YouTube, GitHub, Reddit, Wikipedia) that fail gracefully; zero arbitrary user JavaScript execution.

### Module 07 — Advanced Personalization & Backup
- Full Settings interface covering: General, Appearance, Dashboard, Search, Tabs, Workspaces, Productivity, Website Customization, Keyboard Shortcuts, Notifications, Privacy & Data, Import/Export, and About BraveOS.
- Selective JSON backup/restore validated via Zod with explicit warnings when exporting session URLs, plus complete local data reset with confirmation.

---

## 3. Browser Limitations (Explicit Boundaries)

BraveOS does **not** and cannot:
- Replace Brave's native address bar (omnibox), native toolbar, or native tab strip.
- Modify `brave://`, `chrome://`, extension pages, or Chrome Web Store pages.
- Override Brave Shields, ad-blocking, or built-in privacy protections.
- Synchronize data across devices automatically in v1.0 (all data lives locally in `chrome.storage.local`).
