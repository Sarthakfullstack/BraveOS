import { permissionService } from '@/src/permissions/service';
import { logger } from '@/src/shared/logger';

export interface BrowserBookmarkItem {
  id: string;
  title: string;
  url: string;
  dateAdded?: number;
}

interface ChromeBookmarkNodeRaw {
  id: string;
  title?: string;
  url?: string;
  dateAdded?: number;
}

interface ChromeBookmarksApiLike {
  getRecent(numberOfItems: number): Promise<ChromeBookmarkNodeRaw[]>;
  search(query: string): Promise<ChromeBookmarkNodeRaw[]>;
}

function getChromeBookmarksApi(): ChromeBookmarksApiLike | null {
  const g = globalThis as { chrome?: { bookmarks?: ChromeBookmarksApiLike } };
  return g.chrome?.bookmarks ?? null;
}

function mapBookmarkNodes(nodes: ChromeBookmarkNodeRaw[]): BrowserBookmarkItem[] {
  return nodes
    .filter((node): node is ChromeBookmarkNodeRaw & { url: string } => typeof node.url === 'string' && node.url.length > 0)
    .map((node) => ({
      id: node.id,
      title: node.title?.trim() || node.url,
      url: node.url,
      dateAdded: node.dateAdded,
    }));
}

export const bookmarksAdapter = {
  async getRecent(limit = 8): Promise<BrowserBookmarkItem[]> {
    const status = await permissionService.checkCapability('bookmarks');
    if (status !== 'granted') {
      return [];
    }

    const api = getChromeBookmarksApi();
    if (!api?.getRecent) {
      return [];
    }

    try {
      const nodes = await api.getRecent(limit);
      return mapBookmarkNodes(nodes);
    } catch (error) {
      logger.warn('bookmarksAdapter', 'Failed to read recent bookmarks.', error);
      return [];
    }
  },

  async search(query: string, limit = 24): Promise<BrowserBookmarkItem[]> {
    const status = await permissionService.checkCapability('bookmarks');
    if (status !== 'granted') {
      return [];
    }

    const api = getChromeBookmarksApi();
    if (!api) {
      return [];
    }

    try {
      const clean = query.trim();
      if (!clean) {
        return await this.getRecent(limit);
      }
      const nodes = await api.search(clean);
      return mapBookmarkNodes(nodes).slice(0, limit);
    } catch (error) {
      logger.warn('bookmarksAdapter', 'Failed to search bookmarks.', error);
      return [];
    }
  },
};
