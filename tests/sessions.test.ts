import { describe, expect, it } from 'vitest';
import type { BrowserTabSummary } from '@/src/browser/tabs';
import {
  buildSessionsExport,
  parseSessionsImport,
  sanitizeSessionTabs,
} from '@/src/sessions/service';

describe('Sessions serialization and sanitization', () => {
  it('excludes inaccessible internal browser pages when capturing tabs', () => {
    const raw: BrowserTabSummary[] = [
      { id: 1, windowId: 1, title: 'Settings', url: 'brave://settings/', active: false, pinned: false, audible: false, groupId: -1 },
      { id: 2, windowId: 1, title: 'Extension', url: 'chrome-extension://abc/newtab.html', active: true, pinned: false, audible: false, groupId: -1 },
      { id: 3, windowId: 1, title: 'Blank', url: 'about:blank', active: false, pinned: false, audible: false, groupId: -1 },
      { id: 4, windowId: 1, title: 'WXT', url: 'https://wxt.dev/', active: false, pinned: true, audible: false, groupId: -1 },
    ];

    const result = sanitizeSessionTabs(raw);
    expect(result.excludedCount).toBe(3);
    expect(result.tabs).toEqual([{ title: 'WXT', url: 'https://wxt.dev/', pinned: true }]);
  });

  it('exports and validates imported sessions with Zod and rejects malformed payloads', () => {
    const exported = buildSessionsExport([
      {
        id: 'sess-1',
        name: 'Research',
        profileId: 'general',
        createdAt: 1000,
        updatedAt: 1000,
        tabs: [{ title: 'GitHub', url: 'https://github.com/' }],
      },
    ]);

    const imported = parseSessionsImport(JSON.stringify(exported), 'general');
    expect(imported).toHaveLength(1);
    expect(imported[0]?.name).toBe('Research');

    expect(() =>
      parseSessionsImport(JSON.stringify({ product: 'Invalid', sessions: [] }), 'general'),
    ).toThrow(/Invalid BraveOS sessions export/i);
  });
});
