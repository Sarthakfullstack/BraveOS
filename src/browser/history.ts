import { permissionService } from '@/src/permissions/service';
import { logger } from '@/src/shared/logger';

export interface BrowserHistoryItem {
  id: string;
  title: string;
  url: string;
  lastVisitTime?: number;
}

interface ChromeHistoryRaw {
  id: string;
  title?: string;
  url?: string;
  lastVisitTime?: number;
}

interface ChromeHistoryApiLike {
  search(query: { text: string; maxResults?: number; startTime?: number }): Promise<ChromeHistoryRaw[]>;
}

function getChromeHistoryApi(): ChromeHistoryApiLike | null {
  const g = globalThis as { chrome?: { history?: ChromeHistoryApiLike } };
  return g.chrome?.history ?? null;
}

export const historyAdapter = {
  async getRecent(limit = 6): Promise<BrowserHistoryItem[]> {
    const status = await permissionService.checkCapability('history');
    if (status !== 'granted') {
      return [];
    }

    const api = getChromeHistoryApi();
    if (!api?.search) {
      return [];
    }

    try {
      const items = await api.search({ text: '', maxResults: limit });
      return items
        .filter((item): item is ChromeHistoryRaw & { url: string } => typeof item.url === 'string' && item.url.length > 0)
        .map((item) => ({
          id: item.id,
          title: item.title?.trim() || item.url,
          url: item.url,
          lastVisitTime: item.lastVisitTime,
        }));
    } catch (error) {
      logger.warn('historyAdapter', 'Failed to read recent history.', error);
      return [];
    }
  },
};
