import { afterEach, describe, expect, it, vi } from 'vitest';
import { bookmarksAdapter } from '@/src/browser/bookmarks';
import { historyAdapter } from '@/src/browser/history';
import { tabsAdapter } from '@/src/browser/tabs';
import { permissionService } from '@/src/permissions/service';

describe('permissionService and optional browser adapters', () => {
  const originalChrome = (globalThis as { chrome?: unknown }).chrome;

  afterEach(() => {
    (globalThis as { chrome?: unknown }).chrome = originalChrome;
  });

  it('returns empty arrays safely when optional permissions are unavailable or denied', async () => {
    (globalThis as { chrome?: unknown }).chrome = undefined;

    expect(await permissionService.checkCapability('tabs')).toBe('unavailable');
    expect(await tabsAdapter.queryOpenTabs()).toEqual([]);
    expect(await bookmarksAdapter.getRecent()).toEqual([]);
    expect(await historyAdapter.getRecent()).toEqual([]);
  });

  it('queries and focuses tabs, bookmarks, and history only when permission is granted', async () => {
    const query = vi.fn().mockResolvedValue([
      { id: 10, windowId: 2, title: 'BraveOS Home', url: 'chrome-extension://id/newtab.html', active: true, pinned: false },
    ]);
    const updateTab = vi.fn().mockResolvedValue({});
    const updateWindow = vi.fn().mockResolvedValue({});
    const getRecentBookmarks = vi.fn().mockResolvedValue([
      { id: '1', title: 'WXT Docs', url: 'https://wxt.dev/' },
      { id: 'folder', title: 'Folder' },
    ]);
    const searchHistory = vi.fn().mockResolvedValue([
      { id: 'h1', title: 'GitHub', url: 'https://github.com/' },
    ]);

    (globalThis as { chrome?: unknown }).chrome = {
      permissions: {
        contains: vi.fn().mockResolvedValue(true),
        request: vi.fn().mockResolvedValue(true),
        remove: vi.fn().mockResolvedValue(true),
      },
      tabs: { query, update: updateTab },
      windows: { update: updateWindow },
      bookmarks: { getRecent: getRecentBookmarks, search: getRecentBookmarks },
      history: { search: searchHistory },
    };

    const tabs = await tabsAdapter.queryOpenTabs();
    expect(tabs).toHaveLength(1);
    expect(tabs[0]?.title).toBe('BraveOS Home');

    expect(await tabsAdapter.focusTab(10, 2)).toBe(true);
    expect(updateTab).toHaveBeenCalledWith(10, { active: true });
    expect(updateWindow).toHaveBeenCalledWith(2, { focused: true });

    const bms = await bookmarksAdapter.getRecent(5);
    expect(bms).toHaveLength(1);
    expect(bms[0]?.url).toBe('https://wxt.dev/');

    const hist = await historyAdapter.getRecent(5);
    expect(hist).toHaveLength(1);
    expect(hist[0]?.title).toBe('GitHub');
  });
});
