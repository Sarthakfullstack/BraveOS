import type { OptionalCapability, WidgetId } from '@/src/types/state';

export interface WidgetMetadata {
  id: WidgetId;
  title: string;
  description: string;
  supportsWide: boolean;
  requiredCapability?: OptionalCapability;
  category: 'Core' | 'Navigation' | 'Productivity' | 'Browser';
}

export const WIDGET_REGISTRY: Record<WidgetId, WidgetMetadata> = {
  clock: {
    id: 'clock',
    title: 'Clock & Date',
    description: 'Local time and calendar reference in the central hero.',
    supportsWide: false,
    category: 'Core',
  },
  greeting: {
    id: 'greeting',
    title: 'Workspace Brief',
    description: 'Time-sensitive greeting in the central hero.',
    supportsWide: false,
    category: 'Core',
  },
  shortcuts: {
    id: 'shortcuts',
    title: 'Quick Shortcuts',
    description: 'Custom website links scoped to the active workspace.',
    supportsWide: true,
    category: 'Navigation',
  },
  tasks: {
    id: 'tasks',
    title: 'Daily Tasks',
    description: 'Lightweight checklist stored locally per workspace.',
    supportsWide: true,
    category: 'Productivity',
  },
  notes: {
    id: 'notes',
    title: 'Quick Notes',
    description: 'Autosaving plain-text scratchpad that survives restarts.',
    supportsWide: true,
    category: 'Productivity',
  },
  focus: {
    id: 'focus',
    title: 'Focus Timer',
    description: 'Persistent Pomodoro focus & break timer with workspace durations.',
    supportsWide: false,
    category: 'Productivity',
  },
  bookmarks: {
    id: 'bookmarks',
    title: 'Quick Bookmarks',
    description: 'Displays recent browser bookmarks locally with optional permission.',
    supportsWide: true,
    requiredCapability: 'bookmarks',
    category: 'Browser',
  },
  sessions: {
    id: 'sessions',
    title: 'Saved Sessions',
    description: 'Save, rename, export, and restore window tab sessions locally.',
    supportsWide: true,
    requiredCapability: 'tabs',
    category: 'Browser',
  },
  recent: {
    id: 'recent',
    title: 'Recent Activity',
    description: 'Local recent searches and optional recent browsing history.',
    supportsWide: true,
    requiredCapability: 'history',
    category: 'Browser',
  },
};

export const WIDGET_METADATA_LIST: WidgetMetadata[] = Object.values(WIDGET_REGISTRY);
