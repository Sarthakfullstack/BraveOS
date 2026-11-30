import type { CommandDefinition, CommandRegistryContext } from '../types';

export function buildBrowserAndWorkspaceCommands(
  ctx: CommandRegistryContext,
): CommandDefinition[] {
  return [
    {
      id: 'tabs:find-open-tab',
      title: 'Find open tab',
      description: 'Search across open browser tabs and jump to any tab.',
      category: 'Tabs',
      keywords: ['tab', 'switch', 'open', 'find', 'window'],
      requiredCapability: 'tabs',
      keepsPaletteOpen: true,
      execute: () => {
        if (ctx.enterPaletteMode) {
          ctx.enterPaletteMode('tabs');
        } else {
          ctx.openSettings('privacy');
        }
      },
    },
    {
      id: 'bookmarks:browse',
      title: 'Search browser bookmarks',
      description: 'Search and open items from your Brave bookmarks.',
      category: 'Bookmarks',
      keywords: ['bookmark', 'saved', 'star', 'favorite'],
      requiredCapability: 'bookmarks',
      keepsPaletteOpen: true,
      execute: () => {
        if (ctx.enterPaletteMode) {
          ctx.enterPaletteMode('bookmarks');
        } else {
          ctx.openSettings('privacy');
        }
      },
    },
    {
      id: 'tabs:open-overview',
      title: 'Open Smart Tabs & Sessions',
      description: 'Inspect open tabs, detect duplicates, group tabs, and manage sessions.',
      category: 'Tabs',
      keywords: ['tabs', 'overview', 'smart', 'sessions', 'duplicates', 'group'],
      execute: () => {
        if (ctx.openSmartTabs) {
          ctx.openSmartTabs('overview');
        } else {
          ctx.openSettings('tabs');
        }
      },
    },
    {
      id: 'tabs:find-duplicates',
      title: 'Find duplicate tabs',
      description: 'Review duplicate open tabs using conservative URL matching.',
      category: 'Tabs',
      keywords: ['duplicate', 'tabs', 'close', 'cleanup'],
      requiredCapability: 'tabs',
      execute: () => {
        if (ctx.openSmartTabs) {
          ctx.openSmartTabs('duplicates');
        } else {
          ctx.openSettings('tabs');
        }
      },
    },
    {
      id: 'sessions:save-current',
      title: 'Save current session',
      description: 'Capture current window tabs into a named local session.',
      category: 'Sessions',
      keywords: ['session', 'save', 'window', 'tabs', 'restore'],
      requiredCapability: 'tabs',
      execute: () => {
        if (ctx.openSmartTabs) {
          ctx.openSmartTabs('sessions');
        } else {
          ctx.openSettings('tabs');
        }
      },
    },
    ...ctx.profiles.map((profile): CommandDefinition => ({
      id: `workspace:switch:${profile.id}`,
      title: `Switch workspace: ${profile.name}`,
      description:
        profile.id === ctx.activeProfileId
          ? 'Currently active workspace profile.'
          : profile.description,
      category: 'Workspaces',
      keywords: ['workspace', 'profile', 'switch', profile.name.toLowerCase()],
      execute: async () => {
        await ctx.switchProfile(profile.id);
      },
    })),
    {
      id: 'workspace:manage',
      title: 'Manage workspaces',
      description: 'Create, rename, duplicate, or delete local workspace profiles.',
      category: 'Workspaces',
      keywords: ['profile', 'create', 'duplicate', 'workspace'],
      execute: () => {
        ctx.openProfileManager();
      },
    },
    {
      id: 'websites:open-rules',
      title: 'Customize website rules & CSS',
      description: 'Configure per-site CSS rules, reading width, and presets.',
      category: 'Settings',
      keywords: ['website', 'css', 'rules', 'customize', 'youtube', 'github', 'wikipedia'],
      execute: () => {
        if (ctx.openWebsiteRules) {
          ctx.openWebsiteRules();
        } else {
          ctx.openSettings('websites');
        }
      },
    },
    {
      id: 'dashboard:customize-widgets',
      title: 'Customize dashboard widgets',
      description: 'Enable, reorder, resize, or reset widgets for this workspace.',
      category: 'Dashboard',
      keywords: ['widget', 'layout', 'customize', 'grid'],
      execute: () => {
        ctx.openWidgetCustomizer();
      },
    },
    {
      id: 'dashboard:restore-layout',
      title: 'Restore default widget layout',
      description: 'Reset widget visibility, order, and sizes for the active workspace.',
      category: 'Dashboard',
      keywords: ['reset', 'layout', 'widgets', 'default'],
      execute: async () => {
        await ctx.restoreDefaultLayout();
      },
    },
    {
      id: 'dashboard:toggle-24h',
      title: ctx.use24HourClock ? 'Switch to 12-hour clock' : 'Switch to 24-hour clock',
      description: 'Toggle the hero and top bar clock format.',
      category: 'Dashboard',
      keywords: ['clock', 'time', '24h', '12h', 'format'],
      execute: async () => {
        await ctx.toggle24HourClock();
      },
    },
    {
      id: 'dashboard:toggle-seconds',
      title: ctx.showSeconds ? 'Hide clock seconds' : 'Show clock seconds',
      description: 'Toggle live seconds on the central hero clock.',
      category: 'Dashboard',
      keywords: ['clock', 'seconds', 'time'],
      execute: async () => {
        await ctx.toggleSeconds();
      },
    },
  ];
}
