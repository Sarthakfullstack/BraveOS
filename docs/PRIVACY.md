# BraveOS — Privacy & Data Handling

## 1. Core Privacy Commitments

1. **Local-First Architecture:** All BraveOS data (settings, profiles, shortcuts, notes, tasks, layouts, and future sessions/rules) is stored locally on your machine in `chrome.storage.local`.
2. **Zero Telemetry:** BraveOS contains no analytics SDKs, crash trackers, usage beacons, or remote logging.
3. **Zero Accounts & Zero Cloud Backend (v1.0):** No sign-up, login, or external server is required or contacted.
4. **Zero Remote Code or Fonts:** All application code, icons, and styles are bundled inside the extension package. No `eval`, `new Function`, or remote script loading is used.
5. **Search Privacy:**
   - Queries entered in the BraveOS search bar or command palette are only sent to the search provider you choose when you explicitly submit the search.
   - External search suggestions are **disabled by default**. Any future opt-in suggestion feature will explicitly disclose the provider receiving keystrokes before activation.
   - Search history stored locally is optional and can be cleared in one click.

---

## 2. Storage Limitations (Transparency)

- Because v1.0 stores data exclusively in `chrome.storage.local`, **BraveOS settings and data do not automatically sync across devices**.
- Uninstalling BraveOS removes its extension-local storage unless you have exported a JSON backup beforehand.
- Use **Settings → Import / Export** to create portable local backups.

---

## 3. Backup & Export Safety

- Exported JSON files are validated with strict Zod schemas upon import. Malformed or unrecognized payloads are rejected cleanly.
- Exporting saved browser sessions (Phase 3) includes page titles and URLs; BraveOS displays a clear warning before exporting session data so you can exclude sessions when sharing configurations.
- **Delete All Local Data** in Settings wipes BraveOS storage completely after explicit confirmation and restores clean factory defaults.
