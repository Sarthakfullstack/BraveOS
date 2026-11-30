import type { CommandDefinition, CommandRegistryContext } from '../types';

export function buildProductivityAndSettingsCommands(
  ctx: CommandRegistryContext,
): CommandDefinition[] {
  return [
    {
      id: 'focus:start-pause',
      title: ctx.isFocusRunning ? 'Pause focus timer' : 'Start focus timer',
      description: 'Start or pause the persistent Pomodoro timer.',
      category: 'Focus',
      keywords: ['pomodoro', 'timer', 'start', 'pause', 'focus'],
      execute: async () => {
        if (ctx.startOrPauseFocus) {
          await ctx.startOrPauseFocus();
        } else {
          ctx.openSettings('productivity');
        }
      },
    },
    {
      id: 'focus:reset',
      title: 'Reset focus timer',
      description: 'Reset the active focus or break interval.',
      category: 'Focus',
      keywords: ['pomodoro', 'timer', 'reset', 'focus'],
      execute: async () => {
        if (ctx.resetFocus) {
          await ctx.resetFocus();
        } else {
          ctx.openSettings('productivity');
        }
      },
    },
    {
      id: 'focus:toggle-mode',
      title: ctx.isFocusModeActive ? 'Disable focus mode' : 'Enable focus mode',
      description: 'Toggle local distraction reminder mode on BraveOS Home.',
      category: 'Focus',
      keywords: ['focus', 'mode', 'distraction', 'reminder'],
      execute: async () => {
        if (ctx.toggleFocusMode) {
          await ctx.toggleFocusMode();
        } else {
          ctx.openSettings('notifications');
        }
      },
    },
    {
      id: 'focus:open-settings',
      title: 'Configure focus timer durations',
      description: 'Adjust Pomodoro work, short break, and long break intervals.',
      category: 'Focus',
      keywords: ['pomodoro', 'timer', 'focus', 'break'],
      execute: () => {
        ctx.openSettings('productivity');
      },
    },
    {
      id: 'productivity:clear-completed-tasks',
      title: 'Clear completed tasks',
      description: 'Remove finished tasks from the active workspace.',
      category: 'Productivity',
      keywords: ['tasks', 'done', 'completed', 'clear'],
      execute: async () => {
        if (ctx.clearCompletedTasks) {
          await ctx.clearCompletedTasks();
        }
      },
    },
    {
      id: 'focus:toggle-reminders',
      title: ctx.focusRemindersEnabled
        ? 'Disable focus session reminders'
        : 'Enable focus session reminders',
      description: 'Toggle local notifications for focus intervals.',
      category: 'Productivity',
      keywords: ['focus', 'reminders', 'notifications', 'productivity'],
      execute: async () => {
        await ctx.toggleFocusReminders();
      },
    },
    {
      id: 'app:open-settings',
      title: 'Open settings',
      description: 'Configure BraveOS appearance, search, workspaces, and backups.',
      category: 'Settings',
      keywords: ['preferences', 'options', 'config', 'settings'],
      shortcut: 'Ctrl+,',
      execute: () => {
        ctx.openSettings('general');
      },
    },
    {
      id: 'app:open-permissions',
      title: 'Manage optional permissions & privacy',
      description: 'Review or grant tabs, tabGroups, bookmarks, history, and alarms.',
      category: 'Settings',
      keywords: ['permissions', 'privacy', 'tabs', 'bookmarks', 'history', 'alarms'],
      execute: () => {
        ctx.openSettings('privacy');
      },
    },
    {
      id: 'app:open-shortcuts',
      title: 'View keyboard shortcuts',
      description: 'Inspect in-page and global BraveOS shortcut bindings.',
      category: 'Settings',
      keywords: ['shortcuts', 'hotkeys', 'keybindings', 'keyboard'],
      execute: () => {
        ctx.openSettings('shortcuts');
      },
    },
    {
      id: 'app:open-privacy-backup',
      title: 'Export or import backup',
      description: 'Open Import / Export settings to back up local BraveOS data.',
      category: 'Settings',
      keywords: ['backup', 'json', 'export', 'import', 'privacy'],
      execute: () => {
        ctx.openSettings('backup');
      },
    },
  ];
}
