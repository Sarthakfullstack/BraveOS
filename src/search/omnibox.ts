import { SEARCH_PROVIDERS } from './providers';
import { detectPrefixProvider, resolveSearchQuery } from './router';
import type { SearchProviderId } from '@/src/types/state';

export interface OmniboxSuggestion {
  content: string;
  description: string;
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function buildOmniboxSuggestions(
  rawInput: string,
  defaultProviderId: SearchProviderId,
): OmniboxSuggestion[] {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return [
      { content: 'home', description: 'Open BraveOS Home' },
      { content: 'palette', description: 'Open BraveOS Command Palette' },
    ];
  }

  const detected = detectPrefixProvider(trimmed);
  if (detected.provider && detected.remainder) {
    return [
      {
        content: trimmed,
        description: `Search ${escapeXml(detected.provider.name)} for "${escapeXml(detected.remainder)}"`,
      },
    ];
  }

  const defaultProvider = SEARCH_PROVIDERS[defaultProviderId] ?? SEARCH_PROVIDERS.brave;
  return [
    {
      content: trimmed,
      description: `Search ${escapeXml(defaultProvider.name)} for "${escapeXml(trimmed)}"`,
    },
    {
      content: `yt ${trimmed}`,
      description: `Search YouTube for "${escapeXml(trimmed)}"`,
    },
    {
      content: `gh ${trimmed}`,
      description: `Search GitHub for "${escapeXml(trimmed)}"`,
    },
    {
      content: `wiki ${trimmed}`,
      description: `Search Wikipedia for "${escapeXml(trimmed)}"`,
    },
  ];
}

export type OmniboxAction =
  | { kind: 'open-home' }
  | { kind: 'open-palette' }
  | { kind: 'navigate'; url: string };

export function resolveOmniboxInput(
  rawInput: string,
  defaultProviderId: SearchProviderId,
): OmniboxAction {
  const trimmed = rawInput.trim();
  const lower = trimmed.toLowerCase();

  if (!trimmed || lower === 'home' || lower === 'newtab') {
    return { kind: 'open-home' };
  }
  if (lower === 'palette' || lower === 'cmd' || lower === 'command') {
    return { kind: 'open-palette' };
  }

  const resolved = resolveSearchQuery(trimmed, defaultProviderId);
  if (!resolved) {
    return { kind: 'open-home' };
  }
  return { kind: 'navigate', url: resolved.targetUrl };
}
