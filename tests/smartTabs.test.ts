import { afterEach, describe, expect, it, vi } from 'vitest';
import { tabsAdapter, type BrowserTabSummary } from '@/src/browser/tabs';
import { findDuplicateTabGroups, normalizeUrlForDuplicateCheck } from '@/src/tabs/duplicates';
import { isTabInactive, suggestDomainTabGroups } from '@/src/tabs/grouping';

function makeTab(overrides: Partial<BrowserTabSummary> & { id: number; url: string }): BrowserTabSummary {
  return {
    windowId: 1,
    title: 'Tab',
    active: false,
    pinned: false,
    audible: false,
    groupId: -1,
    ...overrides,
  };
}

describe('Smart Tabs intelligence & grouping', () => {
  const originalChrome = (globalThis as { chrome?: unknown }).chrome;

  afterEach(() => {
    (globalThis as { chrome?: unknown }).chrome = originalChrome;
  });

  it('normalizes URLs conservatively while preserving meaningful query params', () => {
    expect(normalizeUrlForDuplicateCheck('HTTPS://Example.COM:443/path?v=1#')).toBe(
      'https://example.com/path?v=1',
    );
    expect(normalizeUrlForDuplicateCheck('https://www.youtube.com/watch?v=A')).not.toBe(
      normalizeUrlForDuplicateCheck('https://www.youtube.com/watch?v=B'),
    );
    expect(normalizeUrlForDuplicateCheck('brave://settings')).toBeNull();
  });

  it('detects duplicate tabs and prefers keeping the active tab', () => {
    const tabs = [
      makeTab({ id: 1, title: 'GitHub', url: 'https://github.com/wxt-dev/wxt', active: false }),
      makeTab({ id: 2, title: 'GitHub', url: 'https://GITHUB.com:443/wxt-dev/wxt#', active: true }),
      makeTab({ id: 3, title: 'Unique', url: 'https://wxt.dev/' }),
    ];

    const groups = findDuplicateTabGroups(tabs);
    expect(groups).toHaveLength(1);
    expect(groups[0]?.keepTab.id).toBe(2);
    expect(groups[0]?.duplicateTabs.map((t) => t.id)).toEqual([1]);
  });

  it('suggests local domain groups only for ungrouped, non-pinned external tabs', () => {
    const tabs = [
      makeTab({ id: 1, url: 'https://github.com/a' }),
      makeTab({ id: 2, url: 'https://www.github.com/b' }),
      makeTab({ id: 3, url: 'https://github.com/c', pinned: true }),
      makeTab({ id: 4, url: 'https://github.com/d', groupId: 99 }),
      makeTab({ id: 5, url: 'brave://extensions' }),
    ];

    const suggestions = suggestDomainTabGroups(tabs, 2);
    expect(suggestions).toHaveLength(1);
    expect(suggestions[0]?.domain).toBe('github.com');
    expect(suggestions[0]?.tabs.map((t) => t.id)).toEqual([1, 2]);
  });

  it('identifies inactive tabs accurately without counting active or audible tabs', () => {
    const now = 1_000_000_000;
    const oldAccess = now - 45 * 60 * 1000;

    expect(isTabInactive(makeTab({ id: 1, url: 'https://a.com', lastAccessed: oldAccess }), now, 30)).toBe(true);
    expect(isTabInactive(makeTab({ id: 2, url: 'https://a.com', active: true, lastAccessed: oldAccess }), now, 30)).toBe(false);
    expect(isTabInactive(makeTab({ id: 3, url: 'https://a.com', audible: true, lastAccessed: oldAccess }), now, 30)).toBe(false);
  });

  it('creates native tab groups via tabsAdapter only when tabs and tabGroups are granted', async () => {
    const groupFn = vi.fn().mockResolvedValue(77);
    const updateGroupFn = vi.fn().mockResolvedValue({});

    (globalThis as { chrome?: unknown }).chrome = {
      permissions: {
        contains: vi.fn().mockResolvedValue(true),
      },
      tabs: { group: groupFn },
      tabGroups: { update: updateGroupFn },
    };

    const groupId = await tabsAdapter.createTabGroup([1, 2], 'GitHub', 'grey');
    expect(groupId).toBe(77);
    expect(groupFn).toHaveBeenCalledWith({ tabIds: [1, 2] });
    expect(updateGroupFn).toHaveBeenCalledWith(77, { title: 'GitHub', color: 'grey' });
  });
});
