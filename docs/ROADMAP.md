# BraveOS — Development Roadmap

Last verified: 2026-11-30

---

## Phase 0 — Project Foundation
**Status:** Completed (Verified 2026-11-30)

- [x] Inspect workspace and verify Node/npm toolchain
- [x] Scaffold WXT + React + TypeScript (strict) + Vite project
- [x] Configure Manifest V3 (`chrome_url_overrides.newtab`, action popup, background service worker, commands)
- [x] Implement foundational storage abstraction (`StorageAdapter`, Zod schema v1, migration runner, fallback adapter for tests)
- [x] Implement typed runtime messaging protocol & MV3 top-level service worker listeners
- [x] Establish monochrome design tokens (`Dark`, `Light`, `System`)
- [x] Write core project documentation in `docs/`
- [x] Verify clean TypeScript check, unit tests, and WXT production build

**Deliverable:** Functioning extension skeleton that builds cleanly and loads into Brave.

---

## Phase 1 — Visual Foundation
**Status:** Completed (Automated Checks Verified; Manual Brave Verification Pending)

- [x] Build BraveOS Home (`newtab`) layout with top bar, greeting, clock/date, central search bar, shortcuts, and widget workspace
- [x] Implement real theme switching (`dark`, `light`, `system`) with `prefers-reduced-motion` support
- [x] Implement central search router with 7 providers and prefix syntax (`yt`, `gh`, `wiki`, `ddg`, `brave`, `bing`, `g`)
- [x] Implement extensible Widget Registry and initial 9 widgets (clearly marking sample data for browser-dependent widgets)
- [x] Implement widget enable/disable, reorder, size toggle (`compact`/`wide`), and layout reset
- [x] Implement local Workspace Profiles (`General`, `Study`, `Gaming`, `Development`) with create/rename/duplicate/switch/delete
- [x] Implement editable & reorderable Quick Shortcuts per profile
- [x] Implement interactive Command Palette UI prototype with keyboard navigation and highlighted matches
- [x] Implement Settings view across all 13 categories (functional settings for implemented features, honest status for upcoming phases, JSON export/import/reset)
- [x] Implement Action Popup (`popup`) and standalone Palette (`palette`) entrypoints

**Deliverable:** Cohesive, responsive, keyboard-friendly visual product ready to load in Brave.

---

## Phase 2 — Command Centre
**Status:** Completed (Automated Checks Verified; Manual Brave Verification Pending)

- [x] Expand modular command registry with full category coverage
- [x] Wire live permission-aware command states (available / needs permission / unavailable)
- [x] Add live tab switching and bookmark search commands (with optional permission prompt flow)
- [x] Add recent command persistence and omnibox keyword enhancement (`bos`, optional)

---

## Phase 3 — Smart Tabs
**Status:** Completed (Automated Checks Verified; Manual Brave Verification Pending)

- [x] Request optional `tabs`, `tabGroups`, `bookmarks`, and `history` permissions on feature opt-in
- [x] Implement live open tab search and visual overview
- [x] Implement conservative URL normalization and duplicate tab review UI (manual close confirmation)
- [x] Implement native `chrome.tabGroups` manual and heuristic grouping
- [x] Implement window session save, rename, delete, export/import, and safe restoration confirmation

---

## Phase 4 — Productivity
**Status:** Completed (Automated Checks Verified; Manual Brave Verification Pending)

- [x] Persist Pomodoro focus timer using timestamps + `chrome.alarms` for service-worker resilience
- [x] Full profile-scoped tasks CRUD, reordering, and completion statistics
- [x] Autosaving notes with multi-note or profile-scoped scratchpads
- [x] Focus mode distraction reminders

---

## Phase 5 — Website Customization
**Status:** Completed (Automated Checks Verified; Manual Brave Verification Pending)

- [x] Build Permission Manager UI for per-site host permissions and `scripting`
- [x] Implement Website Rules Engine and CSS validator (blocking `@import` and `url()`)
- [x] Implement site presets (YouTube, GitHub, Reddit, Wikipedia) with safe failure modes
- [x] Inject and remove validated CSS cleanly via `chrome.scripting`

---

## Phase 6 — Release Quality
**Status:** Release Candidate 1.0.0 (Automated Suite & Build Verified; Final Brave Manual QA Ready)

- [x] Full accessibility audit (keyboard navigation, ARIA roles/labelled modals, reduced motion)
- [x] Lazy-load optional modals (`SettingsModal`, `SmartTabsModal`, `WebsiteRulesModal`, `WidgetCustomizerModal`, `ProfileManagerModal`) to minimize initial New Tab bundle
- [x] Security & privacy audit (zero `eval`/`new Function`/`dangerouslySetInnerHTML`, zero remote fonts/telemetry, CSS sanitization) and v1 → v4 storage migration tests
- [x] Remove all prototype/phase/sample copy and bump manifest to `1.0.0`
- [x] Produce clean production build (`.output/chrome-mv3`) and distributable zip
- [ ] Final end-to-end manual verification on Brave Browser (Windows) using [TEST_PLAN.md](./TEST_PLAN.md)
