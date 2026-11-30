import { useCallback, useEffect, useMemo, useState } from 'react';
import { useBraveOSStore } from '@/src/app/store';
import { browserRuntime } from '@/src/browser/runtime';
import { CommandPaletteModal } from '@/src/command-palette/CommandPaletteModal';
import { createCommandRegistry } from '@/src/command-palette/registry';
import type { PaletteMode } from '@/src/command-palette/types';
import { ErrorBoundary } from '@/src/components/ErrorBoundary';
import { permissionService } from '@/src/permissions/service';
import { applyThemeToDocument } from '@/src/themes/themeService';
import type { OptionalCapability, PermissionStatus } from '@/src/types/state';

function BraveOSPaletteWindowContent() {
  const {
    state,
    hydrate,
    switchProfile,
    setTheme,
    cycleTheme,
    updateSettings,
    restoreDefaultLayout,
    clearSearchHistory,
    recordCommandExecution,
    startFocus,
    pauseFocus,
    resetFocus,
    toggleFocusMode,
  } = useBraveOSStore();

  const [paletteMode, setPaletteMode] = useState<PaletteMode>('commands');
  const [capabilityStatuses, setCapabilityStatuses] = useState<
    Partial<Record<OptionalCapability, PermissionStatus>>
  >({});

  const refreshPermissions = useCallback(async () => {
    const statuses = await permissionService.checkAllCapabilities();
    setCapabilityStatuses(statuses);
  }, []);

  useEffect(() => {
    void hydrate();
    void refreshPermissions();
  }, [hydrate, refreshPermissions]);

  useEffect(() => {
    applyThemeToDocument(state.settings.theme, state.settings.reducedMotionOverride);
  }, [state.settings.theme, state.settings.reducedMotionOverride]);

  const commands = useMemo(
    () =>
      createCommandRegistry({
        profiles: state.profiles,
        activeProfileId: state.activeProfileId,
        openLinksInNewTab: true,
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
        restoreDefaultLayout,
        clearSearchHistory,
        openSettings: () => void browserRuntime.openNewTab(),
        openWidgetCustomizer: () => void browserRuntime.openNewTab(),
        openProfileManager: () => void browserRuntime.openNewTab(),
        enterPaletteMode: (nextMode) => setPaletteMode(nextMode),
      }),
    [
      state.profiles,
      state.activeProfileId,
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
      restoreDefaultLayout,
      clearSearchHistory,
    ],
  );

  return (
    <CommandPaletteModal
      open
      standalone
      mode={paletteMode}
      onModeChange={setPaletteMode}
      onClose={() => window.close()}
      commands={commands}
      recentCommandIds={state.recentCommandIds}
      capabilityStatuses={capabilityStatuses}
      onRefreshPermissions={refreshPermissions}
      onExecuteCommand={async (id) => {
        await recordCommandExecution(id);
        if (
          !id.startsWith('theme:') &&
          !id.startsWith('workspace:') &&
          id !== 'tabs:find-open-tab' &&
          id !== 'bookmarks:browse'
        ) {
          window.close();
        }
      }}
    />
  );
}

export function BraveOSPaletteWindow() {
  return (
    <ErrorBoundary scope="BraveOSPaletteWindow">
      <BraveOSPaletteWindowContent />
    </ErrorBoundary>
  );
}
