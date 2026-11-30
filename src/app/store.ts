import { create } from 'zustand';
import { alarmsAdapter } from '@/src/browser/alarms';
import {
  completeFocusBlock,
  getNextFocusPhase,
  pauseFocusTimer,
  reconcileTimerState,
  resetFocusTimer,
  startFocusTimer,
} from '@/src/productivity/timer';
import { logger } from '@/src/shared/logger';
import { generateId } from '@/src/shared/url';
import { createDefaultState, createDefaultWidgets } from '@/src/storage/defaults';
import { storageRepository } from '@/src/storage/repository';
import { applyThemeToDocument } from '@/src/themes/themeService';
import type {
  BraveOSState,
  FocusPhase,
  QuickShortcut,
  SavedSession,
  SavedSessionTab,
  SearchProviderId,
  SettingsState,
  TaskItem,
  ThemeMode,
  WebsiteFontPreference,
  WebsitePresetId,
  WebsiteRule,
  WidgetConfig,
  WidgetId,
  WidgetSize,
  WorkspaceProfile,
} from '@/src/types/state';

interface BraveOSStore {
  state: BraveOSState;
  hydrated: boolean;
  loading: boolean;
  error: string | null;
  recoveredFromCorruption: boolean;

  hydrate: () => Promise<void>;
  updateSettings: (patch: Partial<SettingsState>) => Promise<void>;
  setTheme: (theme: ThemeMode) => Promise<void>;
  cycleTheme: () => Promise<void>;

  switchProfile: (profileId: string) => Promise<void>;
  createProfile: (name: string, description?: string) => Promise<WorkspaceProfile>;
  renameProfile: (profileId: string, name: string) => Promise<void>;
  duplicateProfile: (profileId: string) => Promise<WorkspaceProfile | null>;
  deleteProfile: (profileId: string) => Promise<void>;
  setProfileSearchProvider: (providerId: SearchProviderId) => Promise<void>;

  addShortcut: (input: { title: string; url: string; label?: string }) => Promise<void>;
  updateShortcut: (id: string, patch: Partial<Omit<QuickShortcut, 'id'>>) => Promise<void>;
  removeShortcut: (id: string) => Promise<void>;
  moveShortcut: (id: string, direction: 'left' | 'right') => Promise<void>;

  toggleWidget: (widgetId: WidgetId) => Promise<void>;
  setWidgetSize: (widgetId: WidgetId, size: WidgetSize) => Promise<void>;
  moveWidget: (widgetId: WidgetId, direction: 'up' | 'down') => Promise<void>;
  restoreDefaultLayout: () => Promise<void>;

  addTask: (title: string) => Promise<void>;
  toggleTask: (taskId: string) => Promise<void>;
  editTask: (taskId: string, title: string) => Promise<void>;
  deleteTask: (taskId: string) => Promise<void>;
  moveTask: (taskId: string, direction: 'up' | 'down') => Promise<void>;
  clearCompletedTasks: () => Promise<void>;
  setNotes: (notes: string) => Promise<void>;
  updateProfileFocusConfig: (patch: {
    focusMinutes?: number;
    shortBreakMinutes?: number;
    longBreakMinutes?: number;
    longBreakInterval?: number;
  }) => Promise<void>;

  startFocus: () => Promise<void>;
  pauseFocus: () => Promise<void>;
  resetFocus: (phase?: FocusPhase) => Promise<void>;
  completeCurrentFocusBlock: () => Promise<void>;
  startNextSuggestedFocusPhase: () => Promise<void>;
  toggleFocusMode: () => Promise<void>;
  syncExternalState: (nextState: BraveOSState) => void;

  recordSearch: (query: string, providerId: SearchProviderId) => Promise<void>;
  clearSearchHistory: () => Promise<void>;
  recordCommandExecution: (commandId: string) => Promise<void>;

  saveSession: (name: string, tabs: SavedSessionTab[], profileId?: string) => Promise<SavedSession>;
  renameSession: (sessionId: string, name: string) => Promise<void>;
  deleteSession: (sessionId: string) => Promise<void>;
  importSessions: (sessions: SavedSession[]) => Promise<void>;

  addWebsiteRule: (input: {
    domain: string;
    label: string;
    presetId?: WebsitePresetId | null;
    fontFamily?: WebsiteFontPreference;
    readingWidthPx?: number | null;
    simplifiedLayout?: boolean;
    customCss?: string;
    enabled?: boolean;
  }) => Promise<WebsiteRule>;
  updateWebsiteRule: (
    ruleId: string,
    patch: Partial<Omit<WebsiteRule, 'id' | 'domain'>>,
  ) => Promise<void>;
  deleteWebsiteRule: (ruleId: string) => Promise<void>;

  importBackupJson: (rawJson: string) => Promise<void>;
  resetAllData: () => Promise<void>;
}

function updateActiveProfile(
  state: BraveOSState,
  updater: (profile: WorkspaceProfile) => WorkspaceProfile,
): BraveOSState {
  return {
    ...state,
    profiles: state.profiles.map((profile) =>
      profile.id === state.activeProfileId ? updater(profile) : profile,
    ),
  };
}

export function selectActiveProfile(state: BraveOSState): WorkspaceProfile {
  return (
    state.profiles.find((p) => p.id === state.activeProfileId) ??
    state.profiles[0]!
  );
}

export const useBraveOSStore = create<BraveOSStore>((set, get) => {
  let writeChain: Promise<void> = Promise.resolve();
  let hydratePromise: Promise<void> | null = null;

  const persist = (nextState: BraveOSState): Promise<void> => {
    set({ state: nextState, error: null });
    writeChain = writeChain.then(async () => {
      try {
        const saved = await storageRepository.saveState(nextState);
        set({ state: saved });
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Failed to save changes locally.';
        logger.error('store', message, err);
        set({ error: message });
      }
    });
    return writeChain;
  };

  return {
    state: createDefaultState(),
    hydrated: false,
    loading: true,
    error: null,
    recoveredFromCorruption: false,

    async hydrate() {
      if (hydratePromise) {
        return hydratePromise;
      }
      set({ loading: true, error: null });
      hydratePromise = (async () => {
        try {
          const result = await storageRepository.loadState();
          const reconciled = reconcileTimerState(result.state, Date.now());
          const finalState = reconciled.changed
            ? await storageRepository.saveState(reconciled.state)
            : reconciled.state;

          applyThemeToDocument(
            finalState.settings.theme,
            finalState.settings.reducedMotionOverride,
          );
          set({
            state: finalState,
            hydrated: true,
            loading: false,
            recoveredFromCorruption: result.recoveredFromCorruption,
          });
        } catch (err) {
          const message = err instanceof Error ? err.message : 'Failed to initialize BraveOS state.';
          logger.error('store', message, err);
          const fallback = createDefaultState();
          applyThemeToDocument(fallback.settings.theme, fallback.settings.reducedMotionOverride);
          set({
            state: fallback,
            hydrated: true,
            loading: false,
            error: message,
          });
        } finally {
          hydratePromise = null;
        }
      })();
      return hydratePromise;
    },

    async updateSettings(patch) {
      const current = get().state;
      const nextSettings: SettingsState = { ...current.settings, ...patch };
      applyThemeToDocument(nextSettings.theme, nextSettings.reducedMotionOverride);
      await persist({
        ...current,
        settings: nextSettings,
      });
    },

    async setTheme(theme) {
      await get().updateSettings({ theme });
    },

    async cycleTheme() {
      const order: ThemeMode[] = ['dark', 'light', 'system'];
      const currentTheme = get().state.settings.theme;
      const next = order[(order.indexOf(currentTheme) + 1) % order.length] ?? 'dark';
      await get().setTheme(next);
    },

    async switchProfile(profileId) {
      const current = get().state;
      if (!current.profiles.some((p) => p.id === profileId)) {
        return;
      }
      await persist({
        ...current,
        activeProfileId: profileId,
      });
    },

    async createProfile(name, description = '') {
      const trimmed = name.trim().slice(0, 40);
      if (!trimmed) {
        throw new Error('Workspace name cannot be empty.');
      }
      const current = get().state;
      const newProfile: WorkspaceProfile = {
        id: generateId('ws'),
        name: trimmed,
        description: description.trim().slice(0, 120) || 'Custom local workspace profile.',
        isPreset: false,
        defaultSearchProvider: 'brave',
        shortcuts: [
          { id: generateId('sc'), title: 'Brave Search', url: 'https://search.brave.com/', label: 'Search' },
        ],
        widgets: createDefaultWidgets(),
        tasks: [],
        notes: '',
        focusMinutes: 25,
        shortBreakMinutes: 5,
        longBreakMinutes: 15,
        longBreakInterval: 4,
      };
      await persist({
        ...current,
        profiles: [...current.profiles, newProfile],
        activeProfileId: newProfile.id,
      });
      return newProfile;
    },

    async renameProfile(profileId, name) {
      const trimmed = name.trim().slice(0, 40);
      if (!trimmed) {
        return;
      }
      const current = get().state;
      await persist({
        ...current,
        profiles: current.profiles.map((p) =>
          p.id === profileId ? { ...p, name: trimmed } : p,
        ),
      });
    },

    async duplicateProfile(profileId) {
      const current = get().state;
      const source = current.profiles.find((p) => p.id === profileId);
      if (!source) {
        return null;
      }
      const copy: WorkspaceProfile = {
        ...source,
        id: generateId('ws'),
        name: `${source.name} Copy`.slice(0, 40),
        isPreset: false,
        shortcuts: source.shortcuts.map((s) => ({ ...s, id: generateId('sc') })),
        widgets: source.widgets.map((w) => ({ ...w })),
        tasks: source.tasks.map((t) => ({ ...t, id: generateId('task') })),
      };
      await persist({
        ...current,
        profiles: [...current.profiles, copy],
        activeProfileId: copy.id,
      });
      return copy;
    },

    async deleteProfile(profileId) {
      const current = get().state;
      if (current.profiles.length <= 1) {
        return;
      }
      const remaining = current.profiles.filter((p) => p.id !== profileId);
      const nextActiveId =
        current.activeProfileId === profileId ? remaining[0]!.id : current.activeProfileId;
      await persist({
        ...current,
        profiles: remaining,
        activeProfileId: nextActiveId,
      });
    },

    async setProfileSearchProvider(providerId) {
      const current = get().state;
      await persist(
        updateActiveProfile(current, (profile) => ({
          ...profile,
          defaultSearchProvider: providerId,
        })),
      );
    },

    async addShortcut(input) {
      const current = get().state;
      const nextShortcut: QuickShortcut = {
        id: generateId('sc'),
        title: input.title.trim().slice(0, 60),
        url: input.url,
        label: input.label?.trim().slice(0, 24) || undefined,
      };
      await persist(
        updateActiveProfile(current, (profile) => ({
          ...profile,
          shortcuts: [...profile.shortcuts, nextShortcut],
        })),
      );
    },

    async updateShortcut(id, patch) {
      const current = get().state;
      await persist(
        updateActiveProfile(current, (profile) => ({
          ...profile,
          shortcuts: profile.shortcuts.map((s) => (s.id === id ? { ...s, ...patch } : s)),
        })),
      );
    },

    async removeShortcut(id) {
      const current = get().state;
      await persist(
        updateActiveProfile(current, (profile) => ({
          ...profile,
          shortcuts: profile.shortcuts.filter((s) => s.id !== id),
        })),
      );
    },

    async moveShortcut(id, direction) {
      const current = get().state;
      await persist(
        updateActiveProfile(current, (profile) => {
          const list = [...profile.shortcuts];
          const idx = list.findIndex((s) => s.id === id);
          if (idx === -1) return profile;
          const targetIdx = direction === 'left' ? idx - 1 : idx + 1;
          if (targetIdx < 0 || targetIdx >= list.length) return profile;
          const [item] = list.splice(idx, 1);
          list.splice(targetIdx, 0, item!);
          return { ...profile, shortcuts: list };
        }),
      );
    },

    async toggleWidget(widgetId) {
      const current = get().state;
      await persist(
        updateActiveProfile(current, (profile) => ({
          ...profile,
          widgets: profile.widgets.map((w) =>
            w.id === widgetId ? { ...w, enabled: !w.enabled } : w,
          ),
        })),
      );
    },

    async setWidgetSize(widgetId, size) {
      const current = get().state;
      await persist(
        updateActiveProfile(current, (profile) => ({
          ...profile,
          widgets: profile.widgets.map((w) =>
            w.id === widgetId ? { ...w, size } : w,
          ),
        })),
      );
    },

    async moveWidget(widgetId, direction) {
      const current = get().state;
      await persist(
        updateActiveProfile(current, (profile) => {
          const sorted = [...profile.widgets].sort((a, b) => a.order - b.order);
          const idx = sorted.findIndex((w) => w.id === widgetId);
          if (idx === -1) return profile;
          const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
          if (targetIdx < 0 || targetIdx >= sorted.length) return profile;
          const [moved] = sorted.splice(idx, 1);
          sorted.splice(targetIdx, 0, moved!);
          const reindexed: WidgetConfig[] = sorted.map((w, index) => ({
            ...w,
            order: index,
          }));
          return { ...profile, widgets: reindexed };
        }),
      );
    },

    async restoreDefaultLayout() {
      const current = get().state;
      await persist(
        updateActiveProfile(current, (profile) => ({
          ...profile,
          widgets: createDefaultWidgets(),
        })),
      );
    },

    async addTask(title) {
      const trimmed = title.trim().slice(0, 200);
      if (!trimmed) return;
      const current = get().state;
      const item: TaskItem = {
        id: generateId('task'),
        title: trimmed,
        completed: false,
        createdAt: Date.now(),
      };
      await persist(
        updateActiveProfile(current, (profile) => ({
          ...profile,
          tasks: [item, ...profile.tasks],
        })),
      );
    },

    async toggleTask(taskId) {
      const current = get().state;
      await persist(
        updateActiveProfile(current, (profile) => ({
          ...profile,
          tasks: profile.tasks.map((t) =>
            t.id === taskId ? { ...t, completed: !t.completed } : t,
          ),
        })),
      );
    },

    async editTask(taskId, title) {
      const trimmed = title.trim().slice(0, 200);
      if (!trimmed) return;
      const current = get().state;
      await persist(
        updateActiveProfile(current, (profile) => ({
          ...profile,
          tasks: profile.tasks.map((t) => (t.id === taskId ? { ...t, title: trimmed } : t)),
        })),
      );
    },

    async deleteTask(taskId) {
      const current = get().state;
      await persist(
        updateActiveProfile(current, (profile) => ({
          ...profile,
          tasks: profile.tasks.filter((t) => t.id !== taskId),
        })),
      );
    },

    async moveTask(taskId, direction) {
      const current = get().state;
      await persist(
        updateActiveProfile(current, (profile) => {
          const list = [...profile.tasks];
          const idx = list.findIndex((t) => t.id === taskId);
          if (idx === -1) return profile;
          const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
          if (targetIdx < 0 || targetIdx >= list.length) return profile;
          const [item] = list.splice(idx, 1);
          list.splice(targetIdx, 0, item!);
          return { ...profile, tasks: list };
        }),
      );
    },

    async clearCompletedTasks() {
      const current = get().state;
      await persist(
        updateActiveProfile(current, (profile) => ({
          ...profile,
          tasks: profile.tasks.filter((t) => !t.completed),
        })),
      );
    },

    async setNotes(notes) {
      const current = get().state;
      await persist(
        updateActiveProfile(current, (profile) => ({
          ...profile,
          notes: notes.slice(0, 20000),
        })),
      );
    },

    async updateProfileFocusConfig(patch) {
      const current = get().state;
      const updated = updateActiveProfile(current, (profile) => ({
        ...profile,
        ...patch,
      }));
      const active = selectActiveProfile(updated);
      const nextTimer =
        updated.focusTimer.status === 'idle'
          ? resetFocusTimer(updated.focusTimer, updated.focusTimer.phase, active)
          : updated.focusTimer;
      await persist({
        ...updated,
        focusTimer: nextTimer,
      });
    },

    async startFocus() {
      const current = get().state;
      const active = selectActiveProfile(current);
      const nextTimer = startFocusTimer(current.focusTimer, active, Date.now());
      await persist({
        ...current,
        focusTimer: nextTimer,
      });
      if (nextTimer.endTimestamp !== null) {
        await alarmsAdapter.scheduleFocusAlarm(nextTimer.endTimestamp);
      }
    },

    async pauseFocus() {
      const current = get().state;
      const nextTimer = pauseFocusTimer(current.focusTimer, Date.now());
      await alarmsAdapter.clearFocusAlarm();
      await persist({
        ...current,
        focusTimer: nextTimer,
      });
    },

    async resetFocus(phase) {
      const current = get().state;
      const active = selectActiveProfile(current);
      const targetPhase = phase ?? current.focusTimer.phase;
      const nextTimer = resetFocusTimer(current.focusTimer, targetPhase, active);
      await alarmsAdapter.clearFocusAlarm();
      await persist({
        ...current,
        focusTimer: nextTimer,
      });
    },

    async completeCurrentFocusBlock() {
      const current = get().state;
      if (current.focusTimer.status !== 'running') {
        return;
      }
      const nextState = completeFocusBlock(current, Date.now());
      await alarmsAdapter.clearFocusAlarm();
      await persist(nextState);
    },

    async startNextSuggestedFocusPhase() {
      const current = get().state;
      const active = selectActiveProfile(current);
      const nextPhase = getNextFocusPhase(
        current.focusTimer.phase,
        current.focusTimer.completedFocusSessions,
        active.longBreakInterval,
      );
      const reset = resetFocusTimer(current.focusTimer, nextPhase, active);
      const started = startFocusTimer(reset, active, Date.now());
      await persist({
        ...current,
        focusTimer: started,
      });
      if (started.endTimestamp !== null) {
        await alarmsAdapter.scheduleFocusAlarm(started.endTimestamp);
      }
    },

    async toggleFocusMode() {
      const current = get().state;
      await persist({
        ...current,
        focusTimer: {
          ...current.focusTimer,
          focusModeActive: !current.focusTimer.focusModeActive,
        },
      });
    },

    syncExternalState(nextState) {
      applyThemeToDocument(nextState.settings.theme, nextState.settings.reducedMotionOverride);
      set({ state: nextState });
    },

    async recordSearch(query, providerId) {
      const current = get().state;
      if (!current.settings.enableSearchHistory || !query.trim()) {
        return;
      }
      const next = [
        {
          id: generateId('srch'),
          query: query.trim().slice(0, 300),
          providerId,
          timestamp: Date.now(),
        },
        ...current.recentSearches.filter(
          (entry) => entry.query.toLowerCase() !== query.trim().toLowerCase(),
        ),
      ].slice(0, 12);

      await persist({
        ...current,
        recentSearches: next,
      });
    },

    async clearSearchHistory() {
      const current = get().state;
      await persist({
        ...current,
        recentSearches: [],
      });
    },

    async recordCommandExecution(commandId) {
      const current = get().state;
      const next = [
        commandId,
        ...current.recentCommandIds.filter((id) => id !== commandId),
      ].slice(0, 8);
      await persist({
        ...current,
        recentCommandIds: next,
      });
    },

    async saveSession(name, tabs, profileId) {
      const trimmed = name.trim().slice(0, 80);
      if (!trimmed) {
        throw new Error('Session name cannot be empty.');
      }
      if (tabs.length === 0) {
        throw new Error('No restorable external tabs to save.');
      }
      const current = get().state;
      const now = Date.now();
      const session: SavedSession = {
        id: generateId('sess'),
        name: trimmed,
        profileId: profileId ?? current.activeProfileId,
        createdAt: now,
        updatedAt: now,
        tabs,
      };
      await persist({
        ...current,
        savedSessions: [session, ...current.savedSessions].slice(0, 100),
      });
      return session;
    },

    async renameSession(sessionId, name) {
      const trimmed = name.trim().slice(0, 80);
      if (!trimmed) return;
      const current = get().state;
      await persist({
        ...current,
        savedSessions: current.savedSessions.map((session) =>
          session.id === sessionId
            ? { ...session, name: trimmed, updatedAt: Date.now() }
            : session,
        ),
      });
    },

    async deleteSession(sessionId) {
      const current = get().state;
      await persist({
        ...current,
        savedSessions: current.savedSessions.filter((s) => s.id !== sessionId),
      });
    },

    async importSessions(sessions) {
      if (sessions.length === 0) return;
      const current = get().state;
      await persist({
        ...current,
        savedSessions: [...sessions, ...current.savedSessions].slice(0, 100),
      });
    },

    async addWebsiteRule(input) {
      const current = get().state;
      const rule: WebsiteRule = {
        id: generateId('rule'),
        domain: input.domain.trim().toLowerCase().replace(/^www\./, ''),
        label: input.label.trim().slice(0, 80) || input.domain,
        enabled: input.enabled ?? false,
        presetId: input.presetId ?? null,
        simplifiedLayout: input.simplifiedLayout ?? Boolean(input.presetId),
        fontFamily: input.fontFamily ?? 'default',
        readingWidthPx: input.readingWidthPx ?? null,
        customCss: input.customCss ?? '',
        updatedAt: Date.now(),
      };
      await persist({
        ...current,
        websiteRules: [rule, ...current.websiteRules.filter((r) => r.domain !== rule.domain)],
      });
      return rule;
    },

    async updateWebsiteRule(ruleId, patch) {
      const current = get().state;
      await persist({
        ...current,
        websiteRules: current.websiteRules.map((rule) =>
          rule.id === ruleId ? { ...rule, ...patch, updatedAt: Date.now() } : rule,
        ),
      });
    },

    async deleteWebsiteRule(ruleId) {
      const current = get().state;
      await persist({
        ...current,
        websiteRules: current.websiteRules.filter((r) => r.id !== ruleId),
      });
    },

    async importBackupJson(rawJson) {
      const current = get().state;
      const merged = storageRepository.parseAndMergeBackup(rawJson, current);
      applyThemeToDocument(merged.settings.theme, merged.settings.reducedMotionOverride);
      await persist(merged);
    },

    async resetAllData() {
      const fresh = await storageRepository.resetState();
      applyThemeToDocument(fresh.settings.theme, fresh.settings.reducedMotionOverride);
      set({ state: fresh, error: null, recoveredFromCorruption: false });
    },
  };
});
