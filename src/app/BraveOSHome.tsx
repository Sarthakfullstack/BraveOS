import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { selectActiveProfile, useBraveOSStore } from '@/src/app/store';
import { tabsAdapter } from '@/src/browser/tabs';
import { ErrorBoundary } from '@/src/components/ErrorBoundary';
import { CommandPaletteModal } from '@/src/command-palette/CommandPaletteModal';
import { createCommandRegistry } from '@/src/command-palette/registry';
import type { PaletteMode } from '@/src/command-palette/types';
import { HeroSection } from '@/src/dashboard/components/HeroSection';
import { TopBar } from '@/src/dashboard/components/TopBar';
import { WidgetWorkspace } from '@/src/dashboard/WidgetWorkspace';
import { permissionService } from '@/src/permissions/service';
import { LARGE_SESSION_THRESHOLD } from '@/src/sessions/service';
import type { SettingsCategoryId } from '@/src/settings/SettingsModal';
import { subscribeStorageStateChanges } from '@/src/storage/repository';
import type { SmartTabsView } from '@/src/tabs/SmartTabsModal';
import { applyThemeToDocument, subscribeSystemThemeChange } from '@/src/themes/themeService';
import type { OptionalCapability, PermissionStatus, SavedSession } from '@/src/types/state';
import styles from './BraveOSHome.module.css';

const SmartTabsModal = lazy(() =>
  import('@/src/tabs/SmartTabsModal').then((m) => ({ default: m.SmartTabsModal })),
);
const WebsiteRulesModal = lazy(() =>
  import('@/src/website-rules/WebsiteRulesModal').then((m) => ({ default: m.WebsiteRulesModal })),
);
const WidgetCustomizerModal = lazy(() =>
  import('@/src/dashboard/WidgetCustomizerModal').then((m) => ({
    default: m.WidgetCustomizerModal,
  })),
);
const ProfileManagerModal = lazy(() =>
  import('@/src/dashboard/ProfileManagerModal').then((m) => ({ default: m.ProfileManagerModal })),
);
const SettingsModal = lazy(() =>
  import('@/src/settings/SettingsModal').then((m) => ({ default: m.SettingsModal })),
);

function BraveOSHomeContent() {
  const {
    state,
    hydrated,
    loading,
    error,
    recoveredFromCorruption,
    hydrate,
    updateSettings,
    setTheme,
    cycleTheme,
    switchProfile,
    setProfileSearchProvider,
    restoreDefaultLayout,
    recordSearch,
    clearSearchHistory,
    recordCommandExecution,
    startFocus,
    pauseFocus,
    resetFocus,
    startNextSuggestedFocusPhase,
    toggleFocusMode,
    clearCompletedTasks,
    syncExternalState,
  } = useBraveOSStore();

  const [now, setNow] = useState(() => new Date());
  const [searchQuery, setSearchQuery] = useState('');
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [paletteMode, setPaletteMode] = useState<PaletteMode>('commands');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsCategory, setSettingsCategory] = useState<SettingsCategoryId>('general');
  const [customizerOpen, setCustomizerOpen] = useState(false);
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [smartTabsOpen, setSmartTabsOpen] = useState(false);
  const [smartTabsView, setSmartTabsView] = useState<SmartTabsView>('overview');
  const [websiteRulesOpen, setWebsiteRulesOpen] = useState(false);
  const [capabilityStatuses, setCapabilityStatuses] = useState<
    Partial<Record<OptionalCapability, PermissionStatus>>
  >({});

  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const activeProfile = selectActiveProfile(state);

  const refreshPermissions = useCallback(async () => {
    const statuses = await permissionService.checkAllCapabilities();
    setCapabilityStatuses(statuses);
  }, []);

  const requestAndRefreshCapability = useCallback(
    async (capability: OptionalCapability) => {
      await permissionService.requestCapability(capability);
      await refreshPermissions();
    },
    [refreshPermissions],
  );

  useEffect(() => {
    void hydrate();
    void refreshPermissions();
    return subscribeStorageStateChanges((nextState) => {
      syncExternalState(nextState);
    });
  }, [hydrate, refreshPermissions, syncExternalState]);

  useEffect(() => {
    const interval = window.setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => window.clearInterval(interval);
  }, []);

  useEffect(() => {
    applyThemeToDocument(state.settings.theme, state.settings.reducedMotionOverride);
    if (state.settings.theme !== 'system') {
      return;
    }
    return subscribeSystemThemeChange(() => {
      applyThemeToDocument('system', state.settings.reducedMotionOverride);
    });
  }, [state.settings.theme, state.settings.reducedMotionOverride]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const isEditable =
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement ||
        Boolean(target?.isContentEditable);

      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setSettingsOpen(false);
        setCustomizerOpen(false);
        setProfileModalOpen(false);
        setSmartTabsOpen(false);
        setWebsiteRulesOpen(false);
        setPaletteMode('commands');
        setPaletteOpen((prev) => !prev);
        return;
      }

      if ((event.ctrlKey || event.metaKey) && event.key === ',') {
        event.preventDefault();
        setSettingsOpen(true);
        return;
      }

      if (
        event.key === '/' &&
        !isEditable &&
        !paletteOpen &&
        !settingsOpen &&
        !customizerOpen &&
        !profileModalOpen &&
        !smartTabsOpen &&
        !websiteRulesOpen
      ) {
        event.preventDefault();
        searchInputRef.current?.focus();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [paletteOpen, settingsOpen, customizerOpen, profileModalOpen, smartTabsOpen, websiteRulesOpen]);

  const openSmartTabs = useCallback((view: SmartTabsView = 'overview') => {
    setSmartTabsView(view);
    setSmartTabsOpen(true);
  }, []);

  const handleQuickRestoreSession = useCallback(
    (session: SavedSession) => {
      if (session.tabs.length >= LARGE_SESSION_THRESHOLD) {
        openSmartTabs('sessions');
        return;
      }
      void tabsAdapter.openTabsBatch(session.tabs, true);
    },
    [openSmartTabs],
  );

  const commands = useMemo(
    () =>
      createCommandRegistry({
        profiles: state.profiles,
        activeProfileId: state.activeProfileId,
        openLinksInNewTab: state.settings.openLinksInNewTab,
        use24HourClock: state.settings.use24HourClock,
        showSeconds: state.settings.showSeconds,
        compactDensity: state.settings.compactDensity,
        focusRemindersEnabled: state.settings.focusRemindersEnabled,
        isFocusRunning: state.focusTimer.status === 'running',
        isFocusModeActive: state.focusTimer.focusModeActive,
        switchProfile,
        setTheme,
        cycleTheme,
        toggle24HourClock: () =>
          updateSettings({ use24HourClock: !state.settings.use24HourClock }),
        toggleSeconds: () => updateSettings({ showSeconds: !state.settings.showSeconds }),
        toggleCompactDensity: () =>
          updateSettings({ compactDensity: !state.settings.compactDensity }),
        toggleFocusReminders: () =>
          updateSettings({ focusRemindersEnabled: !state.settings.focusRemindersEnabled }),
        startOrPauseFocus: () =>
          state.focusTimer.status === 'running' ? pauseFocus() : startFocus(),
        resetFocus: () => resetFocus(),
        toggleFocusMode,
        clearCompletedTasks,
        restoreDefaultLayout,
        clearSearchHistory,
        openSettings: (category) => {
          setSettingsCategory((category as SettingsCategoryId) ?? 'general');
          setSettingsOpen(true);
        },
        openWidgetCustomizer: () => setCustomizerOpen(true),
        openProfileManager: () => setProfileModalOpen(true),
        openSmartTabs,
        openWebsiteRules: () => setWebsiteRulesOpen(true),
        enterPaletteMode: (nextMode) => setPaletteMode(nextMode),
        focusSearchBar: () => {
          window.setTimeout(() => searchInputRef.current?.focus(), 20);
        },
        prefillSearchPrefix: (prefix) => {
          setSearchQuery(prefix);
          window.setTimeout(() => searchInputRef.current?.focus(), 20);
        },
      }),
    [
      state.profiles,
      state.activeProfileId,
      state.settings.openLinksInNewTab,
      state.settings.use24HourClock,
      state.settings.showSeconds,
      state.settings.compactDensity,
      state.settings.focusRemindersEnabled,
      state.focusTimer.status,
      state.focusTimer.focusModeActive,
      switchProfile,
      setTheme,
      cycleTheme,
      updateSettings,
      startFocus,
      pauseFocus,
      resetFocus,
      toggleFocusMode,
      clearCompletedTasks,
      restoreDefaultLayout,
      clearSearchHistory,
      openSmartTabs,
    ],
  );

  if (!hydrated && loading) {
    return (
      <main className={styles.loadingShell} aria-busy="true">
        <div className={styles.loadingLine}>Loading BraveOS...</div>
      </main>
    );
  }

  return (
    <div className={styles.page}>
      <div className={styles.container}>
        <TopBar
          now={now}
          use24HourClock={state.settings.use24HourClock}
          theme={state.settings.theme}
          activeProfile={activeProfile}
          profiles={state.profiles}
          onSwitchProfile={(id) => void switchProfile(id)}
          onOpenProfileManager={() => setProfileModalOpen(true)}
          onOpenPalette={() => {
            setPaletteMode('commands');
            setPaletteOpen(true);
          }}
          onOpenSmartTabs={() => openSmartTabs('overview')}
          onOpenWebsiteRules={() => setWebsiteRulesOpen(true)}
          onCycleTheme={() => void cycleTheme()}
          onOpenCustomizer={() => setCustomizerOpen(true)}
          onOpenSettings={() => {
            setSettingsCategory('general');
            setSettingsOpen(true);
          }}
        />

        {(error || recoveredFromCorruption) && (
          <div className={styles.banner} role="status">
            {error
              ? `Storage warning: ${error}`
              : 'BraveOS detected corrupted storage and safely restored defaults (raw backup preserved).'}
          </div>
        )}

        {state.settings.focusRemindersEnabled && state.focusTimer.status === 'completed' && (
          <div
            className={styles.banner}
            role="status"
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '12px',
              flexWrap: 'wrap',
            }}
          >
            <span>
              <strong>
                {state.focusTimer.phase === 'focus' ? 'Focus block complete.' : 'Break complete.'}
              </strong>{' '}
              Ready to transition to your next interval.
            </span>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button
                type="button"
                onClick={() => void startNextSuggestedFocusPhase()}
                style={{
                  padding: '4px 10px',
                  borderRadius: 'var(--radius-xs)',
                  backgroundColor: 'var(--accent-fill)',
                  color: 'var(--accent-ink)',
                  fontSize: '12px',
                  fontWeight: 500,
                }}
              >
                Start next interval
              </button>
              <button
                type="button"
                onClick={() => void resetFocus('focus')}
                style={{ fontSize: '12px', color: 'var(--text-muted)' }}
              >
                Dismiss
              </button>
            </div>
          </div>
        )}

        {state.settings.focusRemindersEnabled &&
          state.focusTimer.focusModeActive &&
          state.focusTimer.status !== 'completed' && (
            <div
              className={styles.banner}
              role="status"
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '12px',
                flexWrap: 'wrap',
              }}
            >
              <span>
                <strong>Focus mode active</strong> — local distraction reminder (does not block
                websites).
              </span>
              <button
                type="button"
                onClick={() => void toggleFocusMode()}
                style={{ fontSize: '12px', color: 'var(--text-secondary)' }}
              >
                End focus mode
              </button>
            </div>
          )}

        <main className={styles.main}>
          <HeroSection
            now={now}
            settings={state.settings}
            profile={activeProfile}
            recentSearches={state.recentSearches}
            searchInputRef={searchInputRef}
            searchQuery={searchQuery}
            onSearchQueryChange={setSearchQuery}
            onChangeDefaultProvider={setProfileSearchProvider}
            onRecordSearch={recordSearch}
            onClearHistory={clearSearchHistory}
          />

          <WidgetWorkspace
            now={now}
            capabilityStatuses={capabilityStatuses}
            onRequestCapability={requestAndRefreshCapability}
            onOpenSettings={(cat) => {
              setSettingsCategory((cat as SettingsCategoryId) ?? 'general');
              setSettingsOpen(true);
            }}
            onOpenProfileManager={() => setProfileModalOpen(true)}
            onOpenCustomizer={() => setCustomizerOpen(true)}
            onOpenSmartTabs={openSmartTabs}
            onRestoreSession={handleQuickRestoreSession}
          />
        </main>

        <footer className={styles.footer}>
          <span>BraveOS · Independent third-party extension</span>
          <span>Your browser. Reimagined. · Local-first</span>
        </footer>
      </div>

      <CommandPaletteModal
        open={paletteOpen}
        onClose={() => {
          setPaletteOpen(false);
          setPaletteMode('commands');
        }}
        commands={commands}
        recentCommandIds={state.recentCommandIds}
        capabilityStatuses={capabilityStatuses}
        openLinksInNewTab={state.settings.openLinksInNewTab}
        mode={paletteMode}
        onModeChange={setPaletteMode}
        onRefreshPermissions={refreshPermissions}
        onExecuteCommand={recordCommandExecution}
      />

      <Suspense fallback={null}>
        {smartTabsOpen && (
          <SmartTabsModal
            open={smartTabsOpen}
            initialView={smartTabsView}
            capabilityStatuses={capabilityStatuses}
            onRefreshPermissions={refreshPermissions}
            onClose={() => setSmartTabsOpen(false)}
          />
        )}

        {websiteRulesOpen && (
          <WebsiteRulesModal
            open={websiteRulesOpen}
            onClose={() => setWebsiteRulesOpen(false)}
            onPermissionsChanged={refreshPermissions}
          />
        )}

        {customizerOpen && (
          <WidgetCustomizerModal
            open={customizerOpen}
            onClose={() => setCustomizerOpen(false)}
          />
        )}

        {profileModalOpen && (
          <ProfileManagerModal
            open={profileModalOpen}
            onClose={() => setProfileModalOpen(false)}
          />
        )}

        {settingsOpen && (
          <SettingsModal
            open={settingsOpen}
            initialCategory={settingsCategory}
            onClose={() => setSettingsOpen(false)}
            onOpenWidgetCustomizer={() => setCustomizerOpen(true)}
            onOpenProfileManager={() => setProfileModalOpen(true)}
            onOpenSmartTabs={() => openSmartTabs('overview')}
            onOpenWebsiteRules={() => setWebsiteRulesOpen(true)}
            onPermissionsChanged={refreshPermissions}
          />
        )}
      </Suspense>
    </div>
  );
}

export function BraveOSHome() {
  return (
    <ErrorBoundary scope="BraveOSHome">
      <BraveOSHomeContent />
    </ErrorBoundary>
  );
}
