<div align="center">
  <img src="public/icon/128.png" alt="BraveOS Icon" width="84" height="84" />
  <h1>BraveOS</h1>
  <p><strong>Your browser. Reimagined.</strong></p>
  <p>
    An independent, privacy-first, monochrome Manifest V3 browser environment for
    <strong>Brave</strong> and Chromium browsers — unifying a customizable New Tab workspace,
    command palette, search router, smart tab manager, focus timer, and per-site CSS rules.
  </p>

  <p>
    <a href="https://braveos.pages.dev">
      <img src="https://img.shields.io/badge/website-braveos.pages.dev-151515?style=flat" alt="Live Website" />
    </a>
    <img src="https://img.shields.io/badge/version-1.0.0-151515?style=flat" alt="Version 1.0.0" />
    <img src="https://img.shields.io/badge/manifest-v3-151515?style=flat" alt="Manifest V3" />
    <img src="https://img.shields.io/badge/tests-47%20passing-151515?style=flat" alt="47 Tests Passing" />
    <img src="https://img.shields.io/badge/telemetry-zero-151515?style=flat" alt="Zero Telemetry" />
    <a href="./LICENSE">
      <img src="https://img.shields.io/badge/license-MIT-151515?style=flat" alt="MIT License" />
    </a>
    <a href="https://buymeachai.ezee.li/Sarthakbroke">
      <img src="https://img.shields.io/badge/Buy%20Me%20a%20Chai-support-151515?style=flat" alt="Buy Me a Chai" />
    </a>
  </p>

  <p>
    <a href="https://braveos.pages.dev"><strong>Website</strong></a> ·
    <a href="#features">Features</a> ·
    <a href="#privacy--permissions">Privacy &amp; Permissions</a> ·
    <a href="#installation-load-unpacked">Installation</a> ·
    <a href="#architecture">Architecture</a> ·
    <a href="#development">Development</a> ·
    <a href="#support-braveos">Support</a>
  </p>
</div>

---

> **Independent Project Notice:** BraveOS is an independent third-party open-source extension built on Chromium Manifest V3 APIs. It is not affiliated with, endorsed by, or an official product of Brave Software, Inc.

<div align="center">
  <a href="https://github.com/Sarthakfullstack/BraveOS/releases/download/v1.0.0/braveos-launch.mp4">
    <img src="https://github.com/Sarthakfullstack/BraveOS/releases/download/v1.0.0/braveos-demo.gif" alt="BraveOS v1.0.0 Launch Preview" width="820" />
  </a>
  <p>
    <sub>
      <a href="https://github.com/Sarthakfullstack/BraveOS/releases/download/v1.0.0/braveos-launch.mp4">Watch 1080p Launch Film with Audio (.mp4)</a> ·
      <a href="https://github.com/Sarthakfullstack/BraveOS/releases/download/v1.0.0/braveos-shorts.mp4">Vertical Shorts Cut (1080×1920 .mp4)</a> ·
      <a href="https://github.com/Sarthakfullstack/BraveOS/releases/tag/v1.0.0">Download v1.0.0 Extension (.zip)</a>
    </sub>
  </p>
</div>

---

## Philosophy: Minimalism Without Limitations

Most New Tab extensions fall into one of two traps: visually bloated dashboards full of trackers and ads, or bare pages that barely do anything. **BraveOS** pairs a restrained, high-contrast **premium monochrome** design system (Dark, Light, and System themes) with full keyboard-and-mouse power underneath—without compromising privacy or startup speed.

- **Zero Telemetry & Zero Accounts:** All state lives locally in `chrome.storage.local`. No analytics SDKs, no crash beacons, no cloud lock-in.
- **Zero Remote Code or Fonts:** Everything runs inside the bundled extension under strict CSP (`script-src 'self'; object-src 'self';`).
- **Least-Privilege Permissions:** Installs with **only `"storage"`**. Sensitive permissions (`tabs`, `tabGroups`, `bookmarks`, `history`, `alarms`, `scripting`, and per-domain host access) are strictly optional and requested only when you opt into the feature that needs them.
- **Lightweight Footprint:** Code-split lazy modals keep the initial New Tab script chunk at **~47 KB** (`~201 KB` total zipped extension).

---

## Features

### 1. BraveOS Home (New Tab Workspace)
- **9 Modular Widgets:** `Clock`, `Greeting`, `Shortcuts`, `Tasks`, `Notes`, `Focus`, `Bookmarks`, `Sessions`, and `Recent Activity`—toggleable, reorderable, and resizable (`compact` / `wide`).
- **Workspace Profiles:** Switch instantly between built-in profiles (**General**, **Study**, **Gaming**, **Development**) or create, rename, duplicate, and manage custom profiles with profile-scoped shortcuts, widget layouts, tasks, notes, and focus durations.
- **Adaptive Monochrome Themes:** **Dark**, **Light**, and **System** modes with CSS design tokens and full `prefers-reduced-motion` support.

### 2. Search Router & Omnibox (`bos`)
- **7 Built-In Providers:** Brave Search, Google, DuckDuckGo, Bing, YouTube, Wikipedia, and GitHub.
- **Inline Prefix Routing:** Jump straight to results from the central search bar:
  - `brave <query>` / `br <query>` → Brave Search
  - `g <query>` / `google <query>` → Google
  - `ddg <query>` / `duck <query>` → DuckDuckGo
  - `bing <query>` → Bing
  - `yt <query>` / `youtube <query>` → YouTube
  - `wiki <topic>` / `w <topic>` / `wp <topic>` → Wikipedia
  - `gh <repo>` / `github <repo>` → GitHub Repositories
- **Omnibox Keyword (`bos`):** Type `bos` + `Space` directly in Brave's address bar to run prefixed searches or open BraveOS `home` / `palette`.
- **Keystroke Privacy:** External live search suggestions are disabled by default so keystrokes are never sent externally before submission.

### 3. Universal Command Palette
- Press **`Ctrl+K`** or **`/`** inside BraveOS Home to launch the in-page Command Palette.
- Press **`Alt+Shift+P`** anywhere in the browser (or use the toolbar Popup) to open the standalone extension-owned palette window (`palette.html`)—**without** injecting scripts into third-party websites.
- Covers **11 command categories** (`Navigation`, `Search`, `Workspaces`, `Themes`, `Dashboard`, `Focus`, `Productivity`, `Tabs`, `Bookmarks`, `Sessions`, `Settings`) with keyboard navigation, highlighted match terms, permission-aware actions, and live Tab / Bookmark search modes.

### 4. Smart Tabs & Window Sessions
- **Live Tab Overview & Search:** Filter and switch across open tabs quickly.
- **Conservative Duplicate Detection:** Identifies duplicate tabs via safe URL normalization and lets you review before closing.
- **Native Tab Grouping:** Organize related tabs by domain or manually using Brave's native `chrome.tabGroups`.
- **Session Capture & Restore:** Save open windows as named sessions, rename/delete/export/import sessions, and confirm before restoring large tab sets.

### 5. Focus & Productivity
- **MV3-Resilient Pomodoro Timer:** Powered by persisted timestamps and `chrome.alarms`, ensuring timers stay accurate even when the Manifest V3 background service worker suspends.
- **Focus Mode & Stats:** Tracks daily/total completed focus blocks, supports configurable work/short-break/long-break intervals per workspace profile, and displays non-intrusive distraction reminders.
- **Profile Tasks & Scratchpads:** Add, toggle, edit, reorder, and clear completed tasks, alongside an autosaving plain-text scratchpad per workspace.

### 6. Website Customization (Safe Per-Site CSS Rules)
- Customize specific websites strictly per domain using `chrome.permissions.request` and `chrome.scripting.insertCSS`—**zero arbitrary user JavaScript execution**.
- **Built-in Safe Presets:**
  - `YouTube (Clean)` — hides Shorts shelves and home-feed clutter
  - `GitHub (Compact)` — tightens repository row spacing and reading measure
  - `Reddit (Compact)` — hides promotional clutter and centers feed width
  - `Wikipedia (Reader)` — comfortable serif reading measure and line height
- **Security CSS Validator:** Strips comments before validation and strictly blocks `@import`, `@charset`, external `url(...)` references, `expression()`, `-moz-binding`, `behavior:`, and unclosed braces/quotes.

### 7. Selective Backup, Migrations & Recovery
- **Versioned Storage:** All data is validated at runtime with **Zod** (`schemaVersion: 4` with sequential `v1 → v4` migrations).
- **Corruption Recovery:** Invalid payloads are preserved under a backup key before cleanly resetting to defaults—preventing crash loops.
- **Portable JSON Export/Import:** Selectively export settings, profiles, tasks/notes, website rules, or saved sessions (with an explicit privacy notice before exporting tab URLs).

---

## Privacy & Permissions

BraveOS is audited around a strict **least-privilege, opt-in** permission model. See [docs/PERMISSIONS.md](./docs/PERMISSIONS.md) and [docs/PRIVACY.md](./docs/PRIVACY.md) for full details.

| Permission | Scope | When Requested | Purpose |
| :--- | :--- | :--- | :--- |
| `storage` | Required baseline | On install | Local persistence of settings, profiles, widgets, tasks, notes, rules, and sessions |
| `tabs` | Optional | On feature opt-in | Open tab search, duplicate detection, and window session save/restore |
| `tabGroups` | Optional | On feature opt-in | Organizing tabs into native browser tab groups |
| `bookmarks` | Optional | On feature opt-in | Local bookmark widget and command palette bookmark search |
| `history` | Optional | On feature opt-in | Local Recent Activity widget when enabled |
| `alarms` | Optional | On feature opt-in | Service-worker-resilient Pomodoro timer alarms |
| `scripting` | Optional | On feature opt-in | Injecting validated user CSS into enabled sites |
| `http(s)://*/*` | Optional host | Per domain at runtime | Scoped strictly to individual hostnames you explicitly customize |

---

## Keyboard Shortcuts

| Context | Shortcut | Action |
| :--- | :--- | :--- |
| BraveOS Home | `Ctrl + K` or `/` | Open Command Palette |
| BraveOS Home | `Escape` | Close active modal / palette |
| Command Palette | `↑` / `↓` / `Enter` | Navigate and execute command |
| Any Browser Tab | `Alt + Shift + P` | Open standalone Command Palette window |
| Brave Address Bar | `bos <query>` | Search via BraveOS router or open `home` / `palette` |

*(Global extension shortcuts can also be customized at `brave://extensions/shortcuts`.)*

---

## Installation (Load Unpacked)

### Prerequisites
- **Node.js** 20+ (22 LTS recommended) & **npm**
- **Brave Browser** (or any Chromium-based browser: Chrome, Edge, Vivaldi, Arc)

### Build & Install Locally

```bash
# 1. Clone the repository
git clone https://github.com/Sarthakfullstack/BraveOS.git
cd BraveOS

# 2. Install dependencies
npm install

# 3. Build the production Manifest V3 bundle
npm run build
```

Then load the extension into Brave:

1. Open `brave://extensions`
2. Enable **Developer mode** (top-right toggle)
3. Click **Load unpacked**
4. Select the generated `.output/chrome-mv3` directory
5. Open a new tab (`Ctrl + T`) to launch **BraveOS**

To generate a distributable `.zip` archive (`.output/braveos-1.0.0-chrome.zip`), run:

```bash
npm run zip
```

---

## Architecture

BraveOS is engineered with **WXT**, **React 19**, **TypeScript** (strict mode), **Zustand**, and **Zod**, organized into five cleanly separated layers:

```text
├── entrypoints/
│   ├── background.ts       # MV3 service worker (top-level listeners, alarms, CSS injection, omnibox)
│   ├── newtab/             # BraveOS Home override (chrome_url_overrides.newtab)
│   ├── popup/              # Browser toolbar action popup
│   └── palette/            # Standalone Command Palette window fallback
├── src/
│   ├── app/                # Shell, lazy-loaded modal orchestration, Zustand store, error boundary
│   ├── browser/            # Typed chrome.* API adapters (no direct chrome.* calls in UI)
│   ├── command-palette/    # Modular command registry across 11 categories + palette UI
│   ├── components/         # Shared monochrome UI primitives (Modal, Button, Toggle, Badge)
│   ├── dashboard/          # Widget Workspace, 9 widgets, Customizer & Profile Manager modals
│   ├── messaging/          # Zod-validated runtime message protocol
│   ├── permissions/        # Optional capability & per-domain host permission service
│   ├── productivity/       # Timestamp-based Pomodoro calculations & focus phase logic
│   ├── search/             # 7-provider search router & omnibox command parser
│   ├── sessions/           # Window session serialization & restoration helpers
│   ├── settings/           # 13-category Settings interface & selective JSON backup/restore
│   ├── storage/            # StorageRepository, Zod schemas (v4), migrations (v1→v4), defaults
│   ├── styles/             # Design tokens, reset, and reduced-motion-aware animations
│   ├── tabs/               # Duplicate detector, heuristic domain grouping & Smart Tabs UI
│   ├── themes/             # Dark / Light / System DOM theme service
│   └── website-rules/      # Per-site CSS presets, builder & security validator
├── tests/                  # 14 Vitest + React Testing Library suites (47 tests)
└── docs/                   # Architecture, Permissions, Privacy, Roadmap & QA Checklist
```

Further reading:
- [Architecture Overview](./docs/ARCHITECTURE.md)
- [Permissions Policy](./docs/PERMISSIONS.md)
- [Privacy & Data Handling](./docs/PRIVACY.md)
- [Test Plan & Manual QA Checklist](./docs/TEST_PLAN.md)
- [Development Roadmap](./docs/ROADMAP.md)

---

## Development

```bash
npm run dev        # Start WXT development server with hot reload
npm run typecheck  # Strict TypeScript check (tsc --noEmit)
npm run lint       # ESLint verification
npm test           # Run all 14 Vitest + React Testing Library suites (47 tests)
npm run build      # Build production Manifest V3 extension into .output/chrome-mv3
npm run zip        # Package .output/braveos-1.0.0-chrome.zip
```

---

## Support BraveOS

BraveOS is **100% free and open source** under the [MIT License](./LICENSE)—with no ads, no tracking, and no locked features.

If BraveOS improves your daily workflow and you'd like to support future updates:

- **Donate:** [Buy Me a Chai](https://buymeachai.ezee.li/Sarthakbroke) — support independent open-source development
- **Star the repo:** Clicking ⭐ helps more privacy-focused browser users discover BraveOS.
- **Contribute:** Bug reports, CSS preset fixes, and pull requests are welcome!

<p>
  <a href="https://buymeachai.ezee.li/Sarthakbroke">
    <img src="https://img.shields.io/badge/Buy%20Me%20a%20Chai-Support%20BraveOS-151515?style=for-the-badge" alt="Buy Me a Chai" />
  </a>
</p>

---

## License

Released under the [MIT License](./LICENSE) © 2026 [Sarthak Tiwari](https://github.com/Sarthakfullstack).
