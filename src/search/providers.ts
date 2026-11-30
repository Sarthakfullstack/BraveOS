import type { SearchProviderId } from '@/src/types/state';

export interface SearchProviderConfig {
  id: SearchProviderId;
  name: string;
  shortName: string;
  prefixes: string[];
  homeUrl: string;
  buildSearchUrl: (query: string) => string;
  placeholderHint: string;
}

export const SEARCH_PROVIDERS: Record<SearchProviderId, SearchProviderConfig> = {
  brave: {
    id: 'brave',
    name: 'Brave Search',
    shortName: 'Brave',
    prefixes: ['brave', 'br'],
    homeUrl: 'https://search.brave.com/',
    buildSearchUrl: (query) => `https://search.brave.com/search?q=${encodeURIComponent(query)}`,
    placeholderHint: 'brave <query>',
  },
  google: {
    id: 'google',
    name: 'Google',
    shortName: 'Google',
    prefixes: ['g', 'google'],
    homeUrl: 'https://www.google.com/',
    buildSearchUrl: (query) => `https://www.google.com/search?q=${encodeURIComponent(query)}`,
    placeholderHint: 'g <query>',
  },
  duckduckgo: {
    id: 'duckduckgo',
    name: 'DuckDuckGo',
    shortName: 'DDG',
    prefixes: ['ddg', 'duck'],
    homeUrl: 'https://duckduckgo.com/',
    buildSearchUrl: (query) => `https://duckduckgo.com/?q=${encodeURIComponent(query)}`,
    placeholderHint: 'ddg <query>',
  },
  bing: {
    id: 'bing',
    name: 'Bing',
    shortName: 'Bing',
    prefixes: ['bing'],
    homeUrl: 'https://www.bing.com/',
    buildSearchUrl: (query) => `https://www.bing.com/search?q=${encodeURIComponent(query)}`,
    placeholderHint: 'bing <query>',
  },
  youtube: {
    id: 'youtube',
    name: 'YouTube',
    shortName: 'YouTube',
    prefixes: ['yt', 'youtube'],
    homeUrl: 'https://www.youtube.com/',
    buildSearchUrl: (query) =>
      `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`,
    placeholderHint: 'yt <query>',
  },
  wikipedia: {
    id: 'wikipedia',
    name: 'Wikipedia',
    shortName: 'Wiki',
    prefixes: ['wiki', 'w', 'wp'],
    homeUrl: 'https://en.wikipedia.org/',
    buildSearchUrl: (query) =>
      `https://en.wikipedia.org/w/index.php?search=${encodeURIComponent(query)}`,
    placeholderHint: 'wiki <topic>',
  },
  github: {
    id: 'github',
    name: 'GitHub',
    shortName: 'GitHub',
    prefixes: ['gh', 'github'],
    homeUrl: 'https://github.com/',
    buildSearchUrl: (query) =>
      `https://github.com/search?q=${encodeURIComponent(query)}&type=repositories`,
    placeholderHint: 'gh <repo>',
  },
};

export const SEARCH_PROVIDER_LIST: SearchProviderConfig[] = [
  SEARCH_PROVIDERS.brave,
  SEARCH_PROVIDERS.google,
  SEARCH_PROVIDERS.duckduckgo,
  SEARCH_PROVIDERS.bing,
  SEARCH_PROVIDERS.youtube,
  SEARCH_PROVIDERS.wikipedia,
  SEARCH_PROVIDERS.github,
];
