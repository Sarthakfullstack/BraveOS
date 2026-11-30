import type {
  OptionalCapability,
  SearchProviderId,
  ThemeMode,
  WorkspaceProfile,
} from '@/src/types/state';

export type CommandCategory =
  | 'Navigation'
  | 'Search'
  | 'Workspaces'
  | 'Themes'
  | 'Dashboard'
  | 'Focus'
  | 'Productivity'
  | 'Tabs'
  | 'Bookmarks'
  | 'Sessions'
  | 'Settings';

export type PaletteMode = 'commands' | 'tabs' | 'bookmarks';

export interface CommandDefinition {
  id: string;
  title: string;
  description: string;
  category: CommandCategory;
  keywords: string[];
  shortcut?: string;
  requiredCapability?: OptionalCapability;
  phaseNote?: string;
  keepsPaletteOpen?: boolean;
  execute: () => void | Promise<void>;
}

export interface CommandRegistryContext {
  profiles: WorkspaceProfile[];
  activeProfileId: string;
  openLinksInNewTab: boolean;
  use24HourClock: boolean;
  showSeconds: boolean;
  compactDensity: boolean;
  focusRemindersEnabled: boolean;
  isFocusRunning?: boolean;
  isFocusModeActive?: boolean;
  switchProfile: (id: string) => Promise<void>;
  setTheme: (theme: ThemeMode) => Promise<void>;
  cycleTheme: () => Promise<void>;
  toggle24HourClock: () => Promise<void>;
  toggleSeconds: () => Promise<void>;
  toggleCompactDensity: () => Promise<void>;
  toggleFocusReminders: () => Promise<void>;
  startOrPauseFocus?: () => Promise<void>;
  resetFocus?: () => Promise<void>;
  toggleFocusMode?: () => Promise<void>;
  clearCompletedTasks?: () => Promise<void>;
  restoreDefaultLayout: () => Promise<void>;
  clearSearchHistory: () => Promise<void>;
  openSettings: (category?: string) => void;
  openWidgetCustomizer: () => void;
  openProfileManager: () => void;
  openSmartTabs?: (view?: 'overview' | 'duplicates' | 'sessions') => void;
  openWebsiteRules?: () => void;
  enterPaletteMode?: (mode: PaletteMode) => void;
  focusSearchBar?: () => void;
  prefillSearchPrefix?: (prefix: string) => void;
  setDefaultSearchProvider?: (providerId: SearchProviderId) => Promise<void>;
}
