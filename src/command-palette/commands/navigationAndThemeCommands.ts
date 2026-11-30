import { browserRuntime } from '@/src/browser/runtime';
import type { CommandDefinition, CommandRegistryContext } from '../types';

export function buildNavigationAndThemeCommands(
  ctx: CommandRegistryContext,
): CommandDefinition[] {
  return [
    {
      id: 'nav:new-tab',
      title: 'Open new tab',
      description: 'Launch a fresh BraveOS Home tab.',
      category: 'Navigation',
      keywords: ['tab', 'home', 'braveos', 'new'],
      shortcut: 'Ctrl+T',
      execute: async () => {
        await browserRuntime.openNewTab();
      },
    },
    {
      id: 'nav:standalone-palette',
      title: 'Open standalone command palette window',
      description: 'Open BraveOS Command Palette in its own compact popup window.',
      category: 'Navigation',
      keywords: ['palette', 'window', 'popup', 'command'],
      shortcut: 'Alt+Shift+P',
      execute: async () => {
        await browserRuntime.openStandalonePaletteWindow();
      },
    },
    {
      id: 'theme:toggle',
      title: 'Cycle theme (Dark / Light / System)',
      description: 'Switch between BraveOS monochrome themes.',
      category: 'Themes',
      keywords: ['dark', 'light', 'system', 'appearance', 'theme'],
      execute: async () => {
        await ctx.cycleTheme();
      },
    },
    {
      id: 'theme:dark',
      title: 'Use Dark theme',
      description: 'Apply the default Void #080808 monochrome palette.',
      category: 'Themes',
      keywords: ['dark', 'night', 'void', 'theme'],
      execute: async () => {
        await ctx.setTheme('dark');
      },
    },
    {
      id: 'theme:light',
      title: 'Use Light theme',
      description: 'Apply the crisp paper monochrome palette.',
      category: 'Themes',
      keywords: ['light', 'day', 'paper', 'theme'],
      execute: async () => {
        await ctx.setTheme('light');
      },
    },
    {
      id: 'theme:system',
      title: 'Follow System theme',
      description: 'Match Windows light or dark mode automatically.',
      category: 'Themes',
      keywords: ['system', 'os', 'auto', 'theme'],
      execute: async () => {
        await ctx.setTheme('system');
      },
    },
    {
      id: 'theme:density',
      title: ctx.compactDensity ? 'Use standard widget spacing' : 'Use compact widget spacing',
      description: 'Adjust dashboard card density in the active appearance.',
      category: 'Themes',
      keywords: ['compact', 'density', 'spacing', 'layout'],
      execute: async () => {
        await ctx.toggleCompactDensity();
      },
    },
  ];
}
