export type ThemeMode = 'dark' | 'light' | 'system';

export type ResolvedTheme = 'dark' | 'light';

export type SearchProviderId =
  | 'google'
  | 'brave'
  | 'duckduckgo'
  | 'bing'
  | 'youtube'
  | 'wikipedia'
  | 'github';

export type WidgetId =
  | 'clock'
  | 'greeting'
  | 'bookmarks'
  | 'shortcuts'
  | 'tasks'
  | 'notes'
  | 'focus'
  | 'sessions'
  | 'recent';

export type WidgetSize = 'compact' | 'wide';

export interface WidgetConfig {
  id: WidgetId;
  enabled: boolean;
  order: number;
  size: WidgetSize;
}

export interface QuickShortcut {
  id: string;
  title: string;
  url: string;
  label?: string;
}

export interface TaskItem {
  id: string;
  title: string;
  completed: boolean;
  createdAt: number;
}

export interface WorkspaceProfile {
  id: string;
  name: string;
  description: string;
  isPreset: boolean;
  defaultSearchProvider: SearchProviderId;
  shortcuts: QuickShortcut[];
  widgets: WidgetConfig[];
  tasks: TaskItem[];
  notes: string;
  focusMinutes: number;
  shortBreakMinutes: number;
  longBreakMinutes: number;
  longBreakInterval: number;
}

export interface SettingsState {
  userName: string;
  theme: ThemeMode;
  use24HourClock: boolean;
  showSeconds: boolean;
  showGreeting: boolean;
  showRecentActivity: boolean;
  openLinksInNewTab: boolean;
  enableSearchHistory: boolean;
  enableExternalSuggestions: boolean;
  reducedMotionOverride: 'system' | 'reduce' | 'normal';
  compactDensity: boolean;
  focusRemindersEnabled: boolean;
}

export interface RecentSearchEntry {
  id: string;
  query: string;
  providerId: SearchProviderId;
  timestamp: number;
}

export interface SavedSessionTab {
  title: string;
  url: string;
  pinned?: boolean;
}

export interface SavedSession {
  id: string;
  name: string;
  profileId: string;
  createdAt: number;
  updatedAt: number;
  tabs: SavedSessionTab[];
}

export type FocusPhase = 'focus' | 'shortBreak' | 'longBreak';

export type FocusTimerStatus = 'idle' | 'running' | 'paused' | 'completed';

export interface FocusTimerState {
  phase: FocusPhase;
  status: FocusTimerStatus;
  profileId: string;
  endTimestamp: number | null;
  remainingSeconds: number;
  completedFocusSessions: number;
  lastCompletedAt: number | null;
  focusModeActive: boolean;
}

export interface ProductivityStats {
  completedBlocksToday: number;
  completedBlocksTotal: number;
  focusMinutesTotal: number;
  lastActiveDate: string;
}

export type WebsitePresetId =
  | 'youtube-clean'
  | 'github-compact'
  | 'reddit-compact'
  | 'wikipedia-reader';

export type WebsiteFontPreference = 'default' | 'system-sans' | 'serif' | 'monospace';

export interface WebsiteRule {
  id: string;
  domain: string;
  label: string;
  enabled: boolean;
  presetId: WebsitePresetId | null;
  simplifiedLayout: boolean;
  fontFamily: WebsiteFontPreference;
  readingWidthPx: number | null;
  customCss: string;
  updatedAt: number;
}

export interface BraveOSState {
  schemaVersion: number;
  activeProfileId: string;
  profiles: WorkspaceProfile[];
  settings: SettingsState;
  recentSearches: RecentSearchEntry[];
  recentCommandIds: string[];
  savedSessions: SavedSession[];
  focusTimer: FocusTimerState;
  productivityStats: ProductivityStats;
  websiteRules: WebsiteRule[];
  updatedAt: number;
}

export type PermissionStatus = 'granted' | 'denied' | 'unavailable';

export type OptionalCapability =
  | 'tabs'
  | 'tabGroups'
  | 'bookmarks'
  | 'history'
  | 'alarms'
  | 'scripting';
