# BraveOS — Architectural Decisions (DECISIONS.md)

## ADR-001: WXT + React + TypeScript + Vite
- **Decision:** Use WXT (`wxt`) with `@wxt-dev/module-react`, TypeScript strict mode, and Vite.
- **Reasoning:** WXT provides first-class Manifest V3 bundling, automatic entrypoint discovery (`entrypoints/newtab`, `popup`, `palette`, `background`), typed browser APIs, and clean `.output/chrome-mv3` builds without mixing competing extension frameworks.

## ADR-002: CSS Modules + CSS Custom Properties (No Tailwind / Runtime CSS-in-JS)
- **Decision:** Use CSS Custom Properties (`src/styles/tokens.css`) paired with CSS Modules (`*.module.css`).
- **Reasoning:** Zero runtime style-injection overhead, strict adherence to the exact monochrome hex tokens, deterministic `dark`/`light`/`system` theme switching via `data-theme`, and zero unnecessary CSS framework dependencies.

## ADR-003: Zero Remote Fonts
- **Decision:** Use a curated local system sans-serif, display, and monospace font stack with `tabular-nums` for clocks and metrics.
- **Reasoning:** Guarantees sub-frame text rendering without FOUT, eliminates external font CDN requests (privacy), and works 100% offline.

## ADR-004: Conservative Global Command Shortcut + In-Page New Tab Trigger
- **Decision:** Register `Alt+Shift+P` as the default `chrome.commands` shortcut (`open-palette`) to open the standalone `palette.html` window from any tab, while supporting `Ctrl+K` and `/` inside BraveOS Home as an in-page modal.
- **Reasoning:** `Ctrl+Space` frequently collides with Windows IME / input switching, and `Ctrl+K` is reserved by Chromium's address bar on external pages (so `chrome.commands` cannot reliably claim `Ctrl+K` globally). Inside BraveOS Home, `Ctrl+K` and `/` can be safely intercepted when focus is outside text inputs, while `Alt+Shift+P` (user-remappable at `brave://extensions/shortcuts`) works globally without injecting scripts into external pages.

## ADR-005: Baseline Minimal Permissions (`storage` only in Phase 0/1)
- **Decision:** Start with only `"storage"` in `manifest.permissions` and declare optional capabilities (`tabs`, `tabGroups`, `bookmarks`, `history`, `alarms`, `scripting`) only as their modules are implemented.
- **Reasoning:** Honors least-privilege principles and ensures BraveOS never requests broad permissions before the user opts in. Browser-dependent widgets in Phase 1 display realistic, clearly labeled sample data until Phase 2–5 integrations.

## ADR-006: Versioned Zod Storage Envelope + Environment Adapter
- **Decision:** Wrap `chrome.storage.local` behind `StorageAdapter` with a `localStorage`/memory fallback for unit tests and non-extension browser previews, validated by `BraveOSStateSchema` (Zod).
- **Reasoning:** Enables deterministic Vitest unit/component testing without brittle global mocks while ensuring strict runtime validation and clean forward migrations in Brave.
