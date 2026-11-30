import type {
  BraveOSState,
  FocusTimerState,
  ProductivityStats,
  SettingsState,
  WidgetConfig,
  WorkspaceProfile,
} from '@/src/types/state';
import { CURRENT_SCHEMA_VERSION } from './schema';

export function createDefaultWidgets(overrides?: Partial<Record<WidgetConfig['id'], Partial<WidgetConfig>>>): WidgetConfig[] {
  const base: WidgetConfig[] = [
    { id: 'clock', enabled: true, order: 0, size: 'compact' },
    { id: 'greeting', enabled: true, order: 1, size: 'compact' },
    { id: 'shortcuts', enabled: true, order: 2, size: 'wide' },
    { id: 'tasks', enabled: true, order: 3, size: 'compact' },
    { id: 'notes', enabled: true, order: 4, size: 'compact' },
    { id: 'focus', enabled: true, order: 5, size: 'compact' },
    { id: 'bookmarks', enabled: true, order: 6, size: 'compact' },
    { id: 'sessions', enabled: false, order: 7, size: 'compact' },
    { id: 'recent', enabled: false, order: 8, size: 'wide' },
  ];

  if (!overrides) {
    return base;
  }

  return base.map((widget) => {
    const patch = overrides[widget.id];
    return patch ? { ...widget, ...patch } : widget;
  });
}

export function createDefaultSettings(): SettingsState {
  return {
    userName: '',
    theme: 'dark',
    use24HourClock: false,
    showSeconds: false,
    showGreeting: true,
    showRecentActivity: false,
    openLinksInNewTab: false,
    enableSearchHistory: true,
    enableExternalSuggestions: false,
    reducedMotionOverride: 'system',
    compactDensity: false,
    focusRemindersEnabled: true,
  };
}

export function createPresetProfiles(): WorkspaceProfile[] {
  const now = Date.now();
  return [
    {
      id: 'general',
      name: 'General',
      description: 'Balanced everyday workspace for browsing, notes, and focus.',
      isPreset: true,
      defaultSearchProvider: 'brave',
      shortcuts: [
        { id: 'sc-brave', title: 'Brave Search', url: 'https://search.brave.com/', label: 'Search' },
        { id: 'sc-github', title: 'GitHub', url: 'https://github.com/', label: 'Code' },
        { id: 'sc-youtube', title: 'YouTube', url: 'https://www.youtube.com/', label: 'Media' },
        { id: 'sc-wikipedia', title: 'Wikipedia', url: 'https://en.wikipedia.org/', label: 'Reference' },
        { id: 'sc-proton', title: 'Proton Mail', url: 'https://mail.proton.me/', label: 'Mail' },
        { id: 'sc-calendar', title: 'Calendar', url: 'https://calendar.google.com/', label: 'Schedule' },
      ],
      widgets: createDefaultWidgets(),
      tasks: [
        { id: 'task-1', title: 'Review reading list & close stale tabs', completed: false, createdAt: now },
        { id: 'task-2', title: 'Complete one 25-minute focus block', completed: false, createdAt: now - 1000 },
      ],
      notes: 'Workspace scratchpad — autosaved locally in BraveOS.',
      focusMinutes: 25,
      shortBreakMinutes: 5,
      longBreakMinutes: 15,
      longBreakInterval: 4,
    },
    {
      id: 'study',
      name: 'Study',
      description: 'Quiet research layout with Wikipedia, notes, and Pomodoro timer.',
      isPreset: true,
      defaultSearchProvider: 'wikipedia',
      shortcuts: [
        { id: 'sc-wiki', title: 'Wikipedia', url: 'https://en.wikipedia.org/', label: 'Encyclopedia' },
        { id: 'sc-scholar', title: 'Google Scholar', url: 'https://scholar.google.com/', label: 'Papers' },
        { id: 'sc-arxiv', title: 'arXiv', url: 'https://arxiv.org/', label: 'Preprints' },
        { id: 'sc-mdn', title: 'MDN Web Docs', url: 'https://developer.mozilla.org/', label: 'Docs' },
      ],
      widgets: createDefaultWidgets({
        focus: { enabled: true, order: 2 },
        notes: { enabled: true, order: 3, size: 'wide' },
        tasks: { enabled: true, order: 4 },
        shortcuts: { enabled: true, order: 5 },
        bookmarks: { enabled: false },
      }),
      tasks: [
        { id: 'task-study-1', title: 'Summarize chapter notes before break', completed: false, createdAt: now },
      ],
      notes: 'Study objectives:\n- Define core concepts cleanly\n- Practice recall without notes',
      focusMinutes: 50,
      shortBreakMinutes: 10,
      longBreakMinutes: 20,
      longBreakInterval: 3,
    },
    {
      id: 'gaming',
      name: 'Gaming',
      description: 'Minimal distractions with quick community, wikis, and media links.',
      isPreset: true,
      defaultSearchProvider: 'duckduckgo',
      shortcuts: [
        { id: 'sc-steamdb', title: 'SteamDB', url: 'https://steamdb.info/', label: 'Catalog' },
        { id: 'sc-twitch', title: 'Twitch', url: 'https://www.twitch.tv/', label: 'Streams' },
        { id: 'sc-yt-gaming', title: 'YouTube', url: 'https://www.youtube.com/', label: 'Videos' },
        { id: 'sc-pcgw', title: 'PCGamingWiki', url: 'https://www.pcgamingwiki.com/', label: 'Fixes' },
      ],
      widgets: createDefaultWidgets({
        shortcuts: { enabled: true, order: 2, size: 'wide' },
        sessions: { enabled: true, order: 3 },
        bookmarks: { enabled: true, order: 4 },
        tasks: { enabled: false },
        focus: { enabled: false },
        notes: { enabled: true, order: 5 },
      }),
      tasks: [],
      notes: 'Keybindings, mod list, or server notes.',
      focusMinutes: 25,
      shortBreakMinutes: 5,
      longBreakMinutes: 15,
      longBreakInterval: 4,
    },
    {
      id: 'development',
      name: 'Development',
      description: 'Engineering-first workspace defaulting to GitHub search and tasks.',
      isPreset: true,
      defaultSearchProvider: 'github',
      shortcuts: [
        { id: 'sc-gh', title: 'GitHub', url: 'https://github.com/', label: 'Repos' },
        { id: 'sc-mdn-dev', title: 'MDN Docs', url: 'https://developer.mozilla.org/', label: 'Web API' },
        { id: 'sc-ts', title: 'TypeScript', url: 'https://www.typescriptlang.org/docs/', label: 'Language' },
        { id: 'sc-chrome-ext', title: 'Chrome Extensions', url: 'https://developer.chrome.com/docs/extensions/', label: 'MV3' },
        { id: 'sc-npm', title: 'npm Registry', url: 'https://www.npmjs.com/', label: 'Packages' },
        { id: 'sc-localhost', title: 'Localhost:3000', url: 'http://localhost:3000/', label: 'Dev' },
      ],
      widgets: createDefaultWidgets({
        shortcuts: { enabled: true, order: 2, size: 'wide' },
        tasks: { enabled: true, order: 3 },
        focus: { enabled: true, order: 4 },
        notes: { enabled: true, order: 5 },
        sessions: { enabled: true, order: 6 },
        bookmarks: { enabled: false },
      }),
      tasks: [
        { id: 'task-dev-1', title: 'Run typecheck & unit tests before commit', completed: false, createdAt: now },
        { id: 'task-dev-2', title: 'Verify Manifest V3 service worker restart', completed: false, createdAt: now - 2000 },
      ],
      notes: 'Scratchpad for endpoints, PR notes, and build checks.',
      focusMinutes: 45,
      shortBreakMinutes: 10,
      longBreakMinutes: 20,
      longBreakInterval: 4,
    },
  ];
}

export function getLocalDateKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = (date.getMonth() + 1).toString().padStart(2, '0');
  const d = date.getDate().toString().padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function createDefaultFocusTimerState(
  profileId = 'general',
  focusMinutes = 25,
): FocusTimerState {
  return {
    phase: 'focus',
    status: 'idle',
    profileId,
    endTimestamp: null,
    remainingSeconds: focusMinutes * 60,
    completedFocusSessions: 0,
    lastCompletedAt: null,
    focusModeActive: false,
  };
}

export function createDefaultProductivityStats(): ProductivityStats {
  return {
    completedBlocksToday: 0,
    completedBlocksTotal: 0,
    focusMinutesTotal: 0,
    lastActiveDate: getLocalDateKey(),
  };
}

export function createDefaultState(): BraveOSState {
  const profiles = createPresetProfiles();
  const firstProfile = profiles[0]!;
  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    activeProfileId: firstProfile.id,
    profiles,
    settings: createDefaultSettings(),
    recentSearches: [],
    recentCommandIds: ['nav:new-tab', 'theme:toggle', 'app:open-settings'],
    savedSessions: [],
    focusTimer: createDefaultFocusTimerState(firstProfile.id, firstProfile.focusMinutes),
    productivityStats: createDefaultProductivityStats(),
    websiteRules: [],
    updatedAt: Date.now(),
  };
}
