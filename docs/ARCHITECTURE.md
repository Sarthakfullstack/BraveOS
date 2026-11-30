# BraveOS — System Architecture

## 1. Architectural Principles

1. **Layered Separation:** UI components never invoke `chrome.*` APIs directly. All browser interactions pass through typed service adapters in `src/browser/`.
2. **MV3 Service Worker Resilience:** `entrypoints/background.ts` registers all listeners at top-level evaluation scope and holds no irreplaceable in-memory state. Persistent state lives in `chrome.storage.local` behind versioned Zod-validated schemas.
3. **Runtime Boundary Validation:** All persisted storage reads, imported JSON backups, and extension runtime messages are validated at runtime with Zod schemas.
4. **Minimal Privilege:** Baseline install requires only `storage` (and `chrome_url_overrides.newtab`). Capabilities such as `tabs`, `bookmarks`, `history`, `tabGroups`, `alarms`, `scripting`, and per-site host permissions are requested optionally or deferred until their respective modules are activated.
5. **Sample vs. Live Data Honesty:** Features whose underlying browser APIs are scheduled for later phases clearly display a `Sample` indicator and never claim to reflect live browser state.

---

## 2. Five-Layer Architecture

```text
┌─────────────────────────────────────────────────────────────────────┐
│ A. EXPERIENCE LAYER (src/app, src/components, src/dashboard, ...)   │
│    New Tab, Popup, Palette, Settings, Widgets, Theme Application    │
├─────────────────────────────────────────────────────────────────────┤
│ B. PERSONALIZATION LAYER (src/themes, src/settings,                 │
│    src/dashboard/profiles, src/website-rules)                       │
├─────────────────────────────────────────────────────────────────────┤
│ C. INTELLIGENCE LAYER (src/command-palette, src/search, src/tabs,   │
│    src/sessions, src/productivity)                                  │
├─────────────────────────────────────────────────────────────────────┤
│ D. BROWSER INTEGRATION LAYER (src/browser, src/permissions,         │
│    src/messaging, entrypoints/background.ts)                        │
├─────────────────────────────────────────────────────────────────────┤
│ E. INFRASTRUCTURE LAYER (src/storage, src/types, src/shared)        │
│    StorageAdapter, Zod Schemas, Migrations, Error Boundary, Logger  │
└─────────────────────────────────────────────────────────────────────┘
```

---

## 3. Directory Structure

```text
braveos/
├── entrypoints/
│   ├── background.ts              # MV3 service worker (top-level listeners, command routing)
│   ├── newtab/                    # BraveOS Home (chrome_url_overrides.newtab)
│   ├── popup/                     # Browser action toolbar popup
│   └── palette/                   # Standalone command palette window/tab fallback
├── src/
│   ├── app/                       # Root application shell, view routing, error boundaries
│   ├── components/                # Shared monochrome UI primitives (Button, Modal, Toggle, Badge, etc.)
│   ├── dashboard/                 # Home layout, widget registry, sample/live widget views, profiles
│   ├── command-palette/           # Modular command registry, search/filter engine, modal UI
│   ├── search/                    # Provider registry, prefix router, URL encoder
│   ├── tabs/                      # Tab search, duplicate detection, grouping (Phase 3)
│   ├── sessions/                  # Session serialization & restoration (Phase 3)
│   ├── productivity/              # Tasks, notes, focus timer state & logic
│   ├── website-rules/             # Site rule definitions & CSS validator (Phase 5)
│   ├── themes/                    # Theme tokens (Dark/Light/System) & DOM token applier
│   ├── settings/                  # Settings schema, categories, backup import/export UI
│   ├── permissions/               # Optional permission status & request coordinator
│   ├── browser/                   # Typed Chromium/WXT API adapters (storage, commands, tabs, runtime)
│   ├── storage/                   # Versioned storage repository, Zod validation, migrations
│   ├── messaging/                 # Typed & Zod-validated background <-> UI message protocol
│   ├── shared/                    # Pure utilities (time formatting, fuzzy highlight, safe logger)
│   ├── types/                     # Shared TypeScript interfaces & types
│   └── styles/                    # Global tokens.css, reset.css, animations.css
├── docs/                          # Product, Architecture, Roadmap, Design, Permissions, Privacy, QA, ADRs
├── tests/                         # Unit and component test suites (Vitest + RTL)
├── package.json
├── tsconfig.json
└── wxt.config.ts
```

---

## 4. Storage & Migration Flow

- All BraveOS state is stored under a versioned envelope in `chrome.storage.local` (with an automatic in-memory/localStorage fallback when running unit tests or isolated preview environments where `chrome.storage` is absent).
- Current schema version: `1`.
- On read (`storageService.loadState()`):
  1. Fetch raw payload from `StorageAdapter`.
  2. If missing, initialize from `createDefaultState()`.
  3. Run sequential migrations if `schemaVersion < CURRENT_SCHEMA_VERSION`.
  4. Validate against `BraveOSStateSchema` (Zod). On corruption, recover safely without silent data loss (preserve raw backup key and notify UI).

---

## 5. Messaging Protocol

Messages between UI entrypoints (`newtab`, `popup`, `palette`) and `background.ts` use a discriminated union validated by Zod:

- `PING` -> `{ ok: true, timestamp: number }`
- `OPEN_PALETTE` -> opens standalone `palette.html` window or focuses existing palette
- `OPEN_NEWTAB` -> opens or focuses a BraveOS Home tab
- `GET_EXTENSION_STATUS` -> returns manifest version and active permission snapshot

---

## 6. Command Palette Cross-Context Strategy

- **Inside BraveOS Home:** Opens instantaneously as an in-page modal (`Ctrl+K`, `/`, or UI button).
- **On External Websites:** Triggered via Brave's extension shortcut (`chrome.commands`) or the toolbar Popup. Opens `palette.html` as a compact extension-owned popup window (or tab fallback), avoiding any `<all_urls>` host permission or DOM injection on third-party sites.
