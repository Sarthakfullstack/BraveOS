import type { BrowserTabSummary, TabGroupColor } from '@/src/browser/tabs';

export interface SuggestedTabGroup {
  domain: string;
  suggestedTitle: string;
  color: TabGroupColor;
  tabs: BrowserTabSummary[];
}

const INTERNAL_HOST_PREFIXES = ['chrome', 'brave', 'edge', 'about', 'devtools'];

export function isInternalBrowserUrl(rawUrl: string): boolean {
  const lower = rawUrl.trim().toLowerCase();
  if (!lower) return true;
  if (lower.startsWith('chrome-extension://') || lower.startsWith('moz-extension://')) {
    return true;
  }
  return INTERNAL_HOST_PREFIXES.some((scheme) => lower.startsWith(`${scheme}://`) || lower.startsWith(`${scheme}:`));
}

export function extractDomainForGrouping(rawUrl: string): string | null {
  if (isInternalBrowserUrl(rawUrl)) return null;
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return null;
    }
    return parsed.hostname.replace(/^www\./, '').toLowerCase();
  } catch {
    return null;
  }
}

export function suggestDomainTabGroups(
  tabs: BrowserTabSummary[],
  minTabs = 2,
): SuggestedTabGroup[] {
  const byDomain = new Map<string, BrowserTabSummary[]>();

  for (const tab of tabs) {
    // Only suggest grouping ungrouped, non-pinned tabs
    if (tab.pinned || tab.groupId !== -1) continue;
    const domain = extractDomainForGrouping(tab.url);
    if (!domain) continue;
    const bucket = byDomain.get(domain) ?? [];
    bucket.push(tab);
    byDomain.set(domain, bucket);
  }

  const suggestions: SuggestedTabGroup[] = [];
  for (const [domain, bucket] of byDomain.entries()) {
    if (bucket.length < minTabs) continue;
    const shortLabel = domain.split('.')[0] ?? domain;
    const suggestedTitle =
      shortLabel.charAt(0).toUpperCase() + shortLabel.slice(1);
    suggestions.push({
      domain,
      suggestedTitle,
      color: 'grey',
      tabs: bucket,
    });
  }

  return suggestions.sort((a, b) => b.tabs.length - a.tabs.length);
}

export function isTabInactive(
  tab: BrowserTabSummary,
  nowMs: number,
  thresholdMinutes = 30,
): boolean {
  if (tab.active || tab.audible || tab.pinned) {
    return false;
  }
  if (typeof tab.lastAccessed !== 'number') {
    return false;
  }
  return nowMs - tab.lastAccessed >= thresholdMinutes * 60 * 1000;
}
