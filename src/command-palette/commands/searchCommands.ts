import { browserRuntime } from '@/src/browser/runtime';
import { SEARCH_PROVIDER_LIST } from '@/src/search/providers';
import type { CommandDefinition, CommandRegistryContext } from '../types';

export function buildSearchCommands(ctx: CommandRegistryContext): CommandDefinition[] {
  return [
    {
      id: 'search:focus',
      title: 'Focus search bar',
      description: 'Jump directly to the central search input.',
      category: 'Search',
      keywords: ['find', 'query', 'web', 'search'],
      shortcut: '/',
      execute: () => {
        if (ctx.focusSearchBar) {
          ctx.focusSearchBar();
        } else {
          void browserRuntime.openNewTab();
        }
      },
    },
    ...SEARCH_PROVIDER_LIST.map((provider): CommandDefinition => ({
      id: `search:provider:${provider.id}`,
      title: `Search ${provider.name}`,
      description: `Query ${provider.name} using prefix "${provider.prefixes[0]}" or open its homepage.`,
      category: 'Search',
      keywords: ['search', provider.name.toLowerCase(), ...provider.prefixes],
      execute: async () => {
        if (ctx.prefillSearchPrefix) {
          ctx.prefillSearchPrefix(`${provider.prefixes[0]} `);
          return;
        }
        await browserRuntime.navigateCurrentTab(provider.homeUrl, ctx.openLinksInNewTab);
      },
    })),
    {
      id: 'search:clear-history',
      title: 'Clear recent search history',
      description: 'Remove locally stored recent search queries.',
      category: 'Search',
      keywords: ['clear', 'history', 'privacy', 'search'],
      execute: async () => {
        await ctx.clearSearchHistory();
      },
    },
  ];
}
