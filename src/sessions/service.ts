import type { BrowserTabSummary } from '@/src/browser/tabs';
import { generateId } from '@/src/shared/url';
import { CURRENT_SCHEMA_VERSION, SessionsExportSchema, type SessionsExport } from '@/src/storage/schema';
import type { SavedSession, SavedSessionTab } from '@/src/types/state';

export const LARGE_SESSION_THRESHOLD = 8;

export function isRestorableSessionUrl(rawUrl: string): boolean {
  const trimmed = rawUrl.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function sanitizeSessionTabs(rawTabs: BrowserTabSummary[]): {
  tabs: SavedSessionTab[];
  excludedCount: number;
} {
  const tabs: SavedSessionTab[] = [];
  let excludedCount = 0;

  for (const tab of rawTabs) {
    if (!isRestorableSessionUrl(tab.url)) {
      excludedCount += 1;
      continue;
    }
    tabs.push({
      title: (tab.title || tab.url).trim().slice(0, 300),
      url: tab.url.slice(0, 2048),
      pinned: Boolean(tab.pinned),
    });
  }

  return { tabs, excludedCount };
}

export function buildSessionsExport(sessions: SavedSession[]): SessionsExport {
  return {
    product: 'BraveOS-Sessions',
    exportedAt: Date.now(),
    sessions,
  };
}

export function parseSessionsImport(rawJson: string, fallbackProfileId: string): SavedSession[] {
  const parsedJson: unknown = JSON.parse(rawJson);
  const validated = SessionsExportSchema.safeParse(parsedJson);
  if (!validated.success) {
    throw new Error(
      `Invalid BraveOS sessions export: ${validated.error.issues[0]?.message ?? 'schema mismatch'}`,
    );
  }

  const now = Date.now();
  return validated.data.sessions
    .map((session): SavedSession | null => {
      const restorableTabs = session.tabs.filter((t) => isRestorableSessionUrl(t.url));
      if (restorableTabs.length === 0) {
        return null;
      }
      return {
        ...session,
        id: generateId('sess'),
        profileId: session.profileId || fallbackProfileId,
        updatedAt: now,
        tabs: restorableTabs,
      };
    })
    .filter((s): s is SavedSession => s !== null);
}

export { CURRENT_SCHEMA_VERSION };
