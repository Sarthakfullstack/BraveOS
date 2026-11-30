import { permissionService } from '@/src/permissions/service';
import { logger } from '@/src/shared/logger';

export type TabGroupColor =
  | 'grey'
  | 'blue'
  | 'red'
  | 'yellow'
  | 'green'
  | 'pink'
  | 'purple'
  | 'cyan'
  | 'orange';

export interface BrowserTabSummary {
  id: number;
  windowId: number;
  title: string;
  url: string;
  active: boolean;
  pinned: boolean;
  audible: boolean;
  groupId: number;
  lastAccessed?: number;
}

export interface BrowserTabGroupSummary {
  id: number;
  title: string;
  color: TabGroupColor;
  windowId: number;
}

interface ChromeTabRaw {
  id?: number;
  windowId?: number;
  title?: string;
  url?: string;
  active?: boolean;
  pinned?: boolean;
  audible?: boolean;
  groupId?: number;
  lastAccessed?: number;
}

interface ChromeTabGroupRaw {
  id: number;
  title?: string;
  color?: TabGroupColor;
  windowId: number;
}

interface ChromeTabsApiLike {
  query(queryInfo: Record<string, unknown>): Promise<ChromeTabRaw[]>;
  update(tabId: number, updateProperties: { active?: boolean }): Promise<unknown>;
  create(createProperties: { url?: string; pinned?: boolean }): Promise<{ id?: number }>;
  remove?(tabIds: number | number[]): Promise<void>;
  group?(options: { tabIds: number | number[]; groupId?: number }): Promise<number>;
}

interface ChromeTabGroupsApiLike {
  query?(queryInfo: Record<string, unknown>): Promise<ChromeTabGroupRaw[]>;
  update(
    groupId: number,
    updateProperties: { title?: string; color?: TabGroupColor; collapsed?: boolean },
  ): Promise<unknown>;
}

interface ChromeWindowsApiLike {
  update(windowId: number, updateInfo: { focused?: boolean }): Promise<unknown>;
  create?(createData: { url?: string | string[]; focused?: boolean }): Promise<{ id?: number }>;
}

function getChromeTabApis(): {
  tabs?: ChromeTabsApiLike;
  tabGroups?: ChromeTabGroupsApiLike;
  windows?: ChromeWindowsApiLike;
} {
  return (globalThis as {
    chrome?: {
      tabs?: ChromeTabsApiLike;
      tabGroups?: ChromeTabGroupsApiLike;
      windows?: ChromeWindowsApiLike;
    };
  }).chrome ?? {};
}

function mapRawTabs(rawTabs: ChromeTabRaw[]): BrowserTabSummary[] {
  return rawTabs
    .filter((t): t is ChromeTabRaw & { id: number } => typeof t.id === 'number')
    .map((t) => ({
      id: t.id,
      windowId: typeof t.windowId === 'number' ? t.windowId : -1,
      title: t.title?.trim() || t.url || 'Untitled tab',
      url: t.url ?? '',
      active: Boolean(t.active),
      pinned: Boolean(t.pinned),
      audible: Boolean(t.audible),
      groupId: typeof t.groupId === 'number' ? t.groupId : -1,
      lastAccessed: typeof t.lastAccessed === 'number' ? t.lastAccessed : undefined,
    }));
}

export const tabsAdapter = {
  async queryOpenTabs(currentWindowOnly = false): Promise<BrowserTabSummary[]> {
    const status = await permissionService.checkCapability('tabs');
    if (status !== 'granted') {
      return [];
    }

    const { tabs } = getChromeTabApis();
    if (!tabs?.query) {
      return [];
    }

    try {
      const rawTabs = await tabs.query(currentWindowOnly ? { currentWindow: true } : {});
      return mapRawTabs(rawTabs);
    } catch (error) {
      logger.warn('tabsAdapter', 'Failed to query open tabs.', error);
      return [];
    }
  },

  async focusTab(tabId: number, windowId?: number): Promise<boolean> {
    const status = await permissionService.checkCapability('tabs');
    if (status !== 'granted') {
      return false;
    }

    const { tabs, windows } = getChromeTabApis();
    if (!tabs?.update) {
      return false;
    }

    try {
      await tabs.update(tabId, { active: true });
      if (typeof windowId === 'number' && windowId >= 0 && windows?.update) {
        await windows.update(windowId, { focused: true });
      }
      return true;
    } catch (error) {
      logger.warn('tabsAdapter', `Failed to focus tab ${tabId}.`, error);
      return false;
    }
  },

  async closeTabs(tabIds: number[]): Promise<boolean> {
    if (tabIds.length === 0) return true;
    const status = await permissionService.checkCapability('tabs');
    if (status !== 'granted') {
      return false;
    }

    const { tabs } = getChromeTabApis();
    if (!tabs?.remove) {
      return false;
    }

    try {
      await tabs.remove(tabIds);
      return true;
    } catch (error) {
      logger.warn('tabsAdapter', 'Failed to close tabs.', error);
      return false;
    }
  },

  async isTabGroupsSupported(): Promise<boolean> {
    const { tabs, tabGroups } = getChromeTabApis();
    if (!tabs?.group || !tabGroups?.update) {
      return false;
    }
    const tabGroupStatus = await permissionService.checkCapability('tabGroups');
    const tabsStatus = await permissionService.checkCapability('tabs');
    return tabGroupStatus === 'granted' && tabsStatus === 'granted';
  },

  async queryTabGroups(): Promise<BrowserTabGroupSummary[]> {
    const { tabGroups } = getChromeTabApis();
    if (!tabGroups?.query) {
      return [];
    }
    const status = await permissionService.checkCapability('tabGroups');
    if (status !== 'granted') {
      return [];
    }
    try {
      const raw = await tabGroups.query({});
      return raw.map((g) => ({
        id: g.id,
        title: g.title ?? '',
        color: g.color ?? 'grey',
        windowId: g.windowId,
      }));
    } catch {
      return [];
    }
  },

  async createTabGroup(
    tabIds: number[],
    title: string,
    color: TabGroupColor = 'grey',
  ): Promise<number | null> {
    if (tabIds.length === 0) return null;
    const supported = await this.isTabGroupsSupported();
    if (!supported) {
      return null;
    }

    const { tabs, tabGroups } = getChromeTabApis();
    if (!tabs?.group || !tabGroups?.update) {
      return null;
    }

    try {
      const groupId = await tabs.group({ tabIds });
      await tabGroups.update(groupId, { title: title.trim().slice(0, 40), color });
      return groupId;
    } catch (error) {
      logger.warn('tabsAdapter', 'Failed to create native tab group.', error);
      return null;
    }
  },

  async openTabsBatch(
    items: Array<{ url: string; pinned?: boolean }>,
    inNewWindow: boolean,
  ): Promise<boolean> {
    if (items.length === 0) return false;
    const { tabs, windows } = getChromeTabApis();

    try {
      if (inNewWindow && windows?.create) {
        const urls = items.map((item) => item.url);
        await windows.create({ url: urls, focused: true });
        return true;
      }

      if (tabs?.create) {
        for (const item of items) {
          await tabs.create({ url: item.url, pinned: item.pinned });
        }
        return true;
      }

      return false;
    } catch (error) {
      logger.warn('tabsAdapter', 'Failed to restore session tabs.', error);
      return false;
    }
  },
};
