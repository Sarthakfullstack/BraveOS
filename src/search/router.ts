import type { SearchProviderId } from '@/src/types/state';
import { SEARCH_PROVIDERS, SEARCH_PROVIDER_LIST, type SearchProviderConfig } from './providers';

export interface ParsedSearchQuery {
  provider: SearchProviderConfig;
  cleanQuery: string;
  matchedPrefix: string | null;
  targetUrl: string;
}

const PREFIX_INDEX = new Map<string, SearchProviderConfig>();
for (const provider of SEARCH_PROVIDER_LIST) {
  for (const prefix of provider.prefixes) {
    PREFIX_INDEX.set(prefix.toLowerCase(), provider);
  }
}

export function detectPrefixProvider(rawInput: string): {
  provider: SearchProviderConfig | null;
  prefix: string | null;
  remainder: string;
} {
  const trimmedStart = rawInput.trimStart();
  const spaceIndex = trimmedStart.search(/\s/);

  if (spaceIndex <= 0) {
    return { provider: null, prefix: null, remainder: rawInput.trim() };
  }

  const candidatePrefix = trimmedStart.slice(0, spaceIndex).toLowerCase();
  const matched = PREFIX_INDEX.get(candidatePrefix);

  if (!matched) {
    return { provider: null, prefix: null, remainder: rawInput.trim() };
  }

  const remainder = trimmedStart.slice(spaceIndex + 1).trim();
  return {
    provider: matched,
    prefix: candidatePrefix,
    remainder,
  };
}

export function resolveSearchQuery(
  rawInput: string,
  defaultProviderId: SearchProviderId,
): ParsedSearchQuery | null {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return null;
  }

  const detected = detectPrefixProvider(trimmed);
  const fallbackProvider = SEARCH_PROVIDERS[defaultProviderId] ?? SEARCH_PROVIDERS.brave;

  if (detected.provider) {
    const cleanQuery = detected.remainder;
    return {
      provider: detected.provider,
      cleanQuery,
      matchedPrefix: detected.prefix,
      targetUrl: cleanQuery
        ? detected.provider.buildSearchUrl(cleanQuery)
        : detected.provider.homeUrl,
    };
  }

  return {
    provider: fallbackProvider,
    cleanQuery: trimmed,
    matchedPrefix: null,
    targetUrl: fallbackProvider.buildSearchUrl(trimmed),
  };
}
