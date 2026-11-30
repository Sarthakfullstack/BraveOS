# BraveOS — Test Plan & QA Checklist

## 1. Automated Verification Strategy

### Unit Tests (Vitest)
- **Search Router (`src/search/`):** Default provider routing, prefix parsing (`yt`, `gh`, `wiki`, `ddg`, `brave`, `bing`, `g`), URL encoding of special characters, empty/whitespace handling, custom provider fallback.
- **Storage & Migrations (`src/storage/`):** Default state generation, Zod schema validation, rejection of invalid imports, schema migration path, corrupt payload recovery.
- **Command Registry (`src/command-palette/`):** Command registration, keyword/category filtering, permission-state filtering, recent commands ordering.
- **Productivity & Theme Logic (`src/productivity/`, `src/themes/`):** Theme resolution (`dark`, `light`, `system`), timer state formatting, task CRUD helpers.

### Component Tests (Vitest + React Testing Library)
- **Dashboard (`BraveOSHome`):** Renders greeting, clock, search bar, shortcuts, and enabled widgets; toggles widget visibility and restores default layout.
- **Command Palette (`CommandPaletteModal`):** Opens, filters commands, highlights matching characters, handles ArrowUp/ArrowDown/Enter/Escape, displays empty states.
- **Settings (`SettingsModal` / `SettingsView`):** Switches categories, changes theme & search engine, exports/validates state, resets local data with confirmation.

---

## 2. Reproducible Manual Brave Browser Checklist (Windows)

After running `npm run build`:

1. **Install Unpacked Extension:**
   - Open Brave -> navigate to `brave://extensions`.
   - Enable **Developer mode** (top right).
   - Click **Load unpacked** and select `.output/chrome-mv3` inside the repository.
   - Confirm BraveOS loads with zero manifest or console errors.
2. **New Tab Override:**
   - Open a new tab (`Ctrl+T`). Confirm BraveOS Home renders rapidly with dark monochrome theme.
   - Verify clock, date, greeting, search bar, shortcuts, and default widgets render cleanly.
3. **Theme Switching:**
   - Toggle Dark -> Light -> System in top bar / Settings. Reload tab and confirm theme persists via `chrome.storage.local`.
4. **Search Routing:**
   - Enter `yt lo-fi beats` in central search bar and submit; verify navigation to YouTube search results.
   - Enter a plain query; verify navigation to configured default provider.
5. **Shortcuts & Widgets:**
   - Add, edit, and remove a quick shortcut; reload tab to verify persistence.
   - Open Widget Customizer, toggle a widget, change layout size, reload tab to verify persistence.
6. **Workspace Profiles:**
   - Switch between `General`, `Study`, `Gaming`, and `Development`; create a custom profile, verify profile-scoped shortcuts/widgets persist.
7. **Command Palette & Popup:**
   - Press `Ctrl+K` (or `/`) on BraveOS Home to open the in-page Command Palette. Navigate with `ArrowUp`/`ArrowDown` and `Enter` to execute "Open settings" or "Cycle theme", and `Escape` to close.
   - Click the BraveOS toolbar icon to verify the Action Popup opens, shows `Ready` (live background worker ping), and can launch BraveOS Home or the standalone Command Palette window.
   - Navigate to an external webpage (e.g. `https://example.com`) and press `Alt+Shift+P` (or configure at `brave://extensions/shortcuts`) to verify the standalone Command Palette window opens without injecting scripts into the external page.
8. **Responsive Layouts & Reduced Motion:**
   - Open DevTools (`F12`) on BraveOS Home and resize between desktop (`1280px`), tablet (`820px`), and narrow (`480px`) viewports; confirm the 3 -> 2 -> 1 column widget grid adapts with no horizontal overflow.
   - Toggle **Settings → Appearance → Motion preference → Reduce motion** (or enable Windows "Animation effects: Off") and verify UI transitions disable cleanly.
   - Verify zero DevTools Console or CSP errors across `newtab.html`, `popup.html`, and `palette.html`.
9. **Service Worker Suspension Recovery:**
   - In `brave://extensions`, click **Inspect views: service worker** -> terminate/stop the worker -> trigger the Action Popup or `Alt+Shift+P` -> verify the worker restarts cleanly and handles messages.
10. **Backup Import/Export & Reset:**
   - Export JSON backup in Settings, modify a shortcut, import the backup, and confirm restoration.
   - Paste an invalid JSON string and confirm clean rejection without overwriting active data.
   - Test **Delete All Local Data** confirmation and verify clean reset.
