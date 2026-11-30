import type { BrowserTabSummary } from '@/src/browser/tabs';

export interface DuplicateTabGroup {
  normalizedUrl: string;
  displayUrl: string;
  keepTab: BrowserTabSummary;
  duplicateTabs: BrowserTabSummary[];
  allTabs: BrowserTabSummary[];
}

/**
 * Conservative URL normalization for duplicate detection:
 * - Lowercases scheme & hostname
 * - Strips default ports (:80 / :443)
 * - Preserves path, trailing non-root segments, and ALL meaningful query parameters
 * - Strips only an empty trailing `#`
 */
export function normalizeUrlForDuplicateCheck(rawUrl: string): string | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return null;
    }

    parsed.protocol = parsed.protocol.toLowerCase();
    parsed.hostname = parsed.hostname.toLowerCase();

    if (
      (parsed.protocol === 'http:' && parsed.port === '80') ||
      (parsed.protocol === 'https:' && parsed.port === '443')
    ) {
      parsed.port = '';
    }

    if (parsed.hash === '#') {
      parsed.hash = '';
    }

    return parsed.toString().replace(/#$/, '');
  } catch {
    return null;
  }
}

export function findDuplicateTabGroups(tabs: BrowserTabSummary[]): DuplicateTabGroup[] {
  const buckets = new Map<string, BrowserTabSummary[]>();

  for (const tab of tabs) {
    const normalized = normalizeUrlForDuplicateCheck(tab.url);
    if (!normalized) continue;
    const list = buckets.get(normalized) ?? [];
    list.push(tab);
    buckets.set(normalized, list);
  }

  const groups: DuplicateTabGroup[] = [];
  for (const [normalizedUrl, list] of buckets.entries()) {
    if (list.length < 2) continue;

    // Prefer keeping active or pinned tab, otherwise first tab in order
    const keepTab =
      list.find((t) => t.active) ?? list.find((t) => t.pinned) ?? list[0]!;
    const duplicateTabs = list.filter((t) => t.id !== keepTab.id);

    groups.push({
      normalizedUrl,
      displayUrl: keepTab.url,
      keepTab,
      duplicateTabs,
      allTabs: list,
    });
  }

  return groups;
}
