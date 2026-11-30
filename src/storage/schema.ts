import { z } from 'zod';

export const CURRENT_SCHEMA_VERSION = 4;

export const ThemeModeSchema = z.enum(['dark', 'light', 'system']);

export const SearchProviderIdSchema = z.enum([
  'google',
  'brave',
  'duckduckgo',
  'bing',
  'youtube',
  'wikipedia',
  'github',
]);

export const WidgetIdSchema = z.enum([
  'clock',
  'greeting',
  'bookmarks',
  'shortcuts',
  'tasks',
  'notes',
  'focus',
  'sessions',
  'recent',
]);

export const WidgetSizeSchema = z.enum(['compact', 'wide']);

export const WidgetConfigSchema = z.object({
  id: WidgetIdSchema,
  enabled: z.boolean(),
  order: z.number().int().min(0),
  size: WidgetSizeSchema,
});

export const QuickShortcutSchema = z.object({
  id: z.string().min(1).max(64),
  title: z.string().min(1).max(60),
  url: z.string().url().max(2048),
  label: z.string().max(24).optional(),
});

export const TaskItemSchema = z.object({
  id: z.string().min(1).max(64),
  title: z.string().min(1).max(200),
  completed: z.boolean(),
  createdAt: z.number().nonnegative(),
});

export const WorkspaceProfileSchema = z.object({
  id: z.string().min(1).max(64),
  name: z.string().min(1).max(40),
  description: z.string().max(120),
  isPreset: z.boolean(),
  defaultSearchProvider: SearchProviderIdSchema,
  shortcuts: z.array(QuickShortcutSchema).max(40),
  widgets: z.array(WidgetConfigSchema).min(1).max(20),
  tasks: z.array(TaskItemSchema).max(100),
  notes: z.string().max(20000),
  focusMinutes: z.number().int().min(1).max(180),
  shortBreakMinutes: z.number().int().min(1).max(60),
  longBreakMinutes: z.number().int().min(1).max(90),
  longBreakInterval: z.number().int().min(1).max(12),
});

export const SettingsStateSchema = z.object({
  userName: z.string().max(60),
  theme: ThemeModeSchema,
  use24HourClock: z.boolean(),
  showSeconds: z.boolean(),
  showGreeting: z.boolean(),
  showRecentActivity: z.boolean(),
  openLinksInNewTab: z.boolean(),
  enableSearchHistory: z.boolean(),
  enableExternalSuggestions: z.boolean(),
  reducedMotionOverride: z.enum(['system', 'reduce', 'normal']),
  compactDensity: z.boolean(),
  focusRemindersEnabled: z.boolean(),
});

export const RecentSearchEntrySchema = z.object({
  id: z.string().min(1).max(64),
  query: z.string().min(1).max(300),
  providerId: SearchProviderIdSchema,
  timestamp: z.number().nonnegative(),
});

export const SavedSessionTabSchema = z.object({
  title: z.string().min(1).max(300),
  url: z.string().url().max(2048),
  pinned: z.boolean().optional(),
});

export const SavedSessionSchema = z.object({
  id: z.string().min(1).max(64),
  name: z.string().min(1).max(80),
  profileId: z.string().min(1).max(64),
  createdAt: z.number().nonnegative(),
  updatedAt: z.number().nonnegative(),
  tabs: z.array(SavedSessionTabSchema).min(1).max(200),
});

export const SessionsExportSchema = z.object({
  product: z.literal('BraveOS-Sessions'),
  exportedAt: z.number().nonnegative(),
  sessions: z.array(SavedSessionSchema).max(100),
});

export const FocusPhaseSchema = z.enum(['focus', 'shortBreak', 'longBreak']);

export const FocusTimerStatusSchema = z.enum(['idle', 'running', 'paused', 'completed']);

export const FocusTimerStateSchema = z.object({
  phase: FocusPhaseSchema,
  status: FocusTimerStatusSchema,
  profileId: z.string().min(1).max(64),
  endTimestamp: z.number().nonnegative().nullable(),
  remainingSeconds: z.number().int().min(0).max(86400),
  completedFocusSessions: z.number().int().min(0),
  lastCompletedAt: z.number().nonnegative().nullable(),
  focusModeActive: z.boolean(),
});

export const ProductivityStatsSchema = z.object({
  completedBlocksToday: z.number().int().min(0),
  completedBlocksTotal: z.number().int().min(0),
  focusMinutesTotal: z.number().int().min(0),
  lastActiveDate: z.string().max(20),
});

export const WebsitePresetIdSchema = z.enum([
  'youtube-clean',
  'github-compact',
  'reddit-compact',
  'wikipedia-reader',
]);

export const WebsiteFontPreferenceSchema = z.enum([
  'default',
  'system-sans',
  'serif',
  'monospace',
]);

export const WebsiteRuleSchema = z.object({
  id: z.string().min(1).max(64),
  domain: z.string().min(1).max(255),
  label: z.string().min(1).max(80),
  enabled: z.boolean(),
  presetId: WebsitePresetIdSchema.nullable(),
  simplifiedLayout: z.boolean(),
  fontFamily: WebsiteFontPreferenceSchema,
  readingWidthPx: z.number().int().min(480).max(1600).nullable(),
  customCss: z.string().max(16384),
  updatedAt: z.number().nonnegative(),
});

export const BraveOSStateSchema = z.object({
  schemaVersion: z.number().int().min(1),
  activeProfileId: z.string().min(1).max(64),
  profiles: z.array(WorkspaceProfileSchema).min(1).max(24),
  settings: SettingsStateSchema,
  recentSearches: z.array(RecentSearchEntrySchema).max(30),
  recentCommandIds: z.array(z.string().min(1).max(80)).max(15),
  savedSessions: z.array(SavedSessionSchema).max(100),
  focusTimer: FocusTimerStateSchema,
  productivityStats: ProductivityStatsSchema,
  websiteRules: z.array(WebsiteRuleSchema).max(100),
  updatedAt: z.number().nonnegative(),
});

export const BraveOSBackupSchema = z.object({
  product: z.literal('BraveOS'),
  exportedAt: z.number().nonnegative(),
  schemaVersion: z.number().int().min(1),
  includes: z.object({
    settings: z.boolean(),
    profiles: z.boolean(),
    tasksAndNotes: z.boolean(),
    sessions: z.boolean().optional(),
    websiteRules: z.boolean().optional(),
  }),
  payload: z.object({
    settings: SettingsStateSchema.optional(),
    activeProfileId: z.string().min(1).max(64).optional(),
    profiles: z.array(WorkspaceProfileSchema).min(1).max(24).optional(),
    savedSessions: z.array(SavedSessionSchema).max(100).optional(),
    websiteRules: z.array(WebsiteRuleSchema).max(100).optional(),
  }),
});

export type BraveOSBackup = z.infer<typeof BraveOSBackupSchema>;
export type SessionsExport = z.infer<typeof SessionsExportSchema>;
