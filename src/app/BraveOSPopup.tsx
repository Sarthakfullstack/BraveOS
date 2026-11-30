import { useEffect, useState } from 'react';
import { ArrowRight, Command, Home, Monitor, Moon, Search, Sun } from 'lucide-react';
import { selectActiveProfile, useBraveOSStore } from '@/src/app/store';
import { browserRuntime } from '@/src/browser/runtime';
import { Button } from '@/src/components/Button';
import { ErrorBoundary } from '@/src/components/ErrorBoundary';
import { resolveSearchQuery } from '@/src/search/router';
import { applyThemeToDocument } from '@/src/themes/themeService';
import styles from './BraveOSPopup.module.css';

function BraveOSPopupContent() {
  const { state, hydrated, hydrate, switchProfile, cycleTheme, recordSearch } =
    useBraveOSStore();
  const [query, setQuery] = useState('');
  const [workerOnline, setWorkerOnline] = useState<boolean | null>(null);

  useEffect(() => {
    void hydrate();
    void browserRuntime.sendMessage<{ ok: boolean }>({ type: 'PING' }).then((res) => {
      setWorkerOnline(Boolean(res?.ok));
    });
  }, [hydrate]);

  useEffect(() => {
    applyThemeToDocument(state.settings.theme, state.settings.reducedMotionOverride);
  }, [state.settings.theme, state.settings.reducedMotionOverride]);

  const activeProfile = selectActiveProfile(state);
  const ThemeIcon =
    state.settings.theme === 'dark'
      ? Moon
      : state.settings.theme === 'light'
        ? Sun
        : Monitor;

  const handleSearch = async (event: React.FormEvent) => {
    event.preventDefault();
    const resolved = resolveSearchQuery(query, activeProfile.defaultSearchProvider);
    if (!resolved) return;
    if (resolved.cleanQuery) {
      await recordSearch(resolved.cleanQuery, resolved.provider.id);
    }
    await browserRuntime.openNewTab(resolved.targetUrl);
    window.close();
  };

  return (
    <div className={styles.popup}>
      <header className={styles.header}>
        <div className={styles.brand}>
          <span className={styles.mark} aria-hidden="true" />
          <span className={styles.wordmark}>BraveOS</span>
        </div>
        <div className={styles.status}>
          <span className={styles.dot} />
          <span>{workerOnline ? 'Ready' : hydrated ? 'Local' : '...'}</span>
        </div>
      </header>

      <form className={styles.searchForm} onSubmit={(e) => void handleSearch(e)}>
        <Search size={14} color="var(--text-muted)" />
        <input
          type="text"
          className={styles.searchInput}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Quick search (supports yt, gh, wiki...)"
          autoFocus
        />
        <button type="submit" className={styles.submitBtn} aria-label="Search">
          <ArrowRight size={13} />
        </button>
      </form>

      <div className={styles.section}>
        <div className={styles.sectionLabel}>Workspace</div>
        <div className={styles.profileRow}>
          {state.profiles.map((p) => (
            <button
              key={p.id}
              type="button"
              className={`${styles.profileChip} ${
                p.id === activeProfile.id ? styles.profileChipActive : ''
              }`.trim()}
              onClick={() => void switchProfile(p.id)}
            >
              {p.name}
            </button>
          ))}
        </div>
      </div>

      <div className={styles.actions}>
        <Button
          variant="primary"
          size="md"
          onClick={() => {
            void browserRuntime.openStandalonePaletteWindow();
            window.close();
          }}
        >
          <Command size={14} />
          Open Command Palette
        </Button>

        <Button
          variant="secondary"
          size="md"
          onClick={() => {
            void browserRuntime.openNewTab();
            window.close();
          }}
        >
          <Home size={14} />
          Open BraveOS Home
        </Button>

        <Button variant="ghost" size="sm" onClick={() => void cycleTheme()}>
          <ThemeIcon size={13} />
          Theme: {state.settings.theme}
        </Button>
      </div>

      <footer className={styles.footer}>
        <span>Global shortcut: Alt+Shift+P</span>
        <span>v{browserRuntime.getVersion()}</span>
      </footer>
    </div>
  );
}

export function BraveOSPopup() {
  return (
    <ErrorBoundary scope="BraveOSPopup">
      <BraveOSPopupContent />
    </ErrorBoundary>
  );
}
