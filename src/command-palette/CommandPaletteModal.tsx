import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Bookmark, Command, Globe, Lock, Search, ShieldCheck } from 'lucide-react';
import { bookmarksAdapter, type BrowserBookmarkItem } from '@/src/browser/bookmarks';
import { browserRuntime } from '@/src/browser/runtime';
import { tabsAdapter, type BrowserTabSummary } from '@/src/browser/tabs';
import { Badge } from '@/src/components/Badge';
import { Button } from '@/src/components/Button';
import { Modal } from '@/src/components/Modal';
import { permissionService } from '@/src/permissions/service';
import { splitHighlightSegments } from '@/src/shared/highlight';
import { getHostnameLabel } from '@/src/shared/url';
import type { OptionalCapability, PermissionStatus } from '@/src/types/state';
import { filterAndRankCommands } from './registry';
import type { CommandDefinition, PaletteMode } from './types';
import styles from './CommandPaletteModal.module.css';

interface CommandPaletteModalProps {
  open: boolean;
  onClose: () => void;
  commands: CommandDefinition[];
  recentCommandIds: string[];
  capabilityStatuses: Partial<Record<OptionalCapability, PermissionStatus>>;
  openLinksInNewTab?: boolean;
  mode?: PaletteMode;
  onModeChange?: (mode: PaletteMode) => void;
  onRefreshPermissions?: () => Promise<void> | void;
  onExecuteCommand: (commandId: string) => Promise<void> | void;
  standalone?: boolean;
}

type PaletteEntry =
  | {
      kind: 'command';
      id: string;
      title: string;
      description: string;
      group: string;
      shortcut?: string;
      available: boolean;
      needsPermission: OptionalCapability | null;
      unavailableReason?: string;
      command: CommandDefinition;
    }
  | {
      kind: 'tab';
      id: string;
      title: string;
      description: string;
      group: string;
      tab: BrowserTabSummary;
    }
  | {
      kind: 'bookmark';
      id: string;
      title: string;
      description: string;
      group: string;
      bookmark: BrowserBookmarkItem;
    };

export function CommandPaletteModal({
  open,
  onClose,
  commands,
  recentCommandIds,
  capabilityStatuses,
  openLinksInNewTab = false,
  mode: controlledMode,
  onModeChange,
  onRefreshPermissions,
  onExecuteCommand,
  standalone = false,
}: CommandPaletteModalProps) {
  const [internalMode, setInternalMode] = useState<PaletteMode>('commands');
  const mode = controlledMode ?? internalMode;
  const setMode = (next: PaletteMode) => {
    setInternalMode(next);
    onModeChange?.(next);
  };

  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [executingId, setExecutingId] = useState<string | null>(null);
  const [pendingPermission, setPendingPermission] = useState<{
    capability: OptionalCapability;
    targetCommand: CommandDefinition;
  } | null>(null);
  const [permissionMessage, setPermissionMessage] = useState<string | null>(null);

  const [openTabs, setOpenTabs] = useState<BrowserTabSummary[]>([]);
  const [bookmarks, setBookmarks] = useState<BrowserBookmarkItem[]>([]);
  const [loadingLive, setLoadingLive] = useState(false);

  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setSelectedIndex(0);
      setPendingPermission(null);
      setPermissionMessage(null);
      if (!controlledMode) {
        setInternalMode('commands');
      }
      setTimeout(() => {
        inputRef.current?.focus();
      }, 10);
    }
  }, [open, controlledMode]);

  // Load open tabs when granted and palette is open
  useEffect(() => {
    if (!open || capabilityStatuses.tabs !== 'granted') {
      setOpenTabs([]);
      return;
    }
    let cancelled = false;
    setLoadingLive(true);
    void tabsAdapter
      .queryOpenTabs()
      .then((list) => {
        if (!cancelled) setOpenTabs(list);
      })
      .finally(() => {
        if (!cancelled) setLoadingLive(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open, capabilityStatuses.tabs, mode]);

  // Load bookmarks when granted and searching or in bookmarks mode
  useEffect(() => {
    if (!open || capabilityStatuses.bookmarks !== 'granted') {
      setBookmarks([]);
      return;
    }
    if (mode !== 'bookmarks' && !query.trim()) {
      setBookmarks([]);
      return;
    }
    let cancelled = false;
    setLoadingLive(true);
    void bookmarksAdapter
      .search(query, mode === 'bookmarks' ? 30 : 5)
      .then((list) => {
        if (!cancelled) setBookmarks(list);
      })
      .finally(() => {
        if (!cancelled) setLoadingLive(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open, capabilityStatuses.bookmarks, mode, query]);

  const rankedCommands = useMemo(
    () => filterAndRankCommands(commands, query, recentCommandIds, capabilityStatuses),
    [commands, query, recentCommandIds, capabilityStatuses],
  );

  const recentSet = useMemo(() => new Set(recentCommandIds), [recentCommandIds]);

  const grouped = useMemo((): Array<[string, PaletteEntry[]]> => {
    const clean = query.trim().toLowerCase();

    if (mode === 'tabs') {
      const matchingTabs = openTabs
        .filter(
          (tab) =>
            !clean ||
            tab.title.toLowerCase().includes(clean) ||
            tab.url.toLowerCase().includes(clean),
        )
        .map(
          (tab): PaletteEntry => ({
            kind: 'tab',
            id: `tab:${tab.id}`,
            title: tab.title,
            description: tab.url || 'Browser internal page',
            group: 'Open Tabs',
            tab,
          }),
        );
      return matchingTabs.length > 0 ? [['Open Tabs', matchingTabs]] : [];
    }

    if (mode === 'bookmarks') {
      const matchingBookmarks = bookmarks.map(
        (bm): PaletteEntry => ({
          kind: 'bookmark',
          id: `bm:${bm.id}`,
          title: bm.title,
          description: getHostnameLabel(bm.url),
          group: 'Bookmarks',
          bookmark: bm,
        }),
      );
      return matchingBookmarks.length > 0 ? [['Bookmarks', matchingBookmarks]] : [];
    }

    const map = new Map<string, PaletteEntry[]>();
    const toCommandEntry = (
      item: (typeof rankedCommands)[number],
      groupName: string,
    ): PaletteEntry => ({
      kind: 'command',
      id: item.command.id,
      title: item.command.title,
      description: item.command.description,
      group: groupName,
      shortcut: item.command.shortcut,
      available: item.available,
      needsPermission: item.needsPermission,
      unavailableReason: item.unavailableReason,
      command: item.command,
    });

    if (!clean) {
      const recentItems = rankedCommands.filter(
        (item) => recentSet.has(item.command.id) && item.available,
      );
      if (recentItems.length > 0) {
        map.set(
          'Recent',
          recentItems.slice(0, 4).map((item) => toCommandEntry(item, 'Recent')),
        );
      }
      const recentIdsShown = new Set((map.get('Recent') ?? []).map((i) => i.id));
      for (const item of rankedCommands) {
        if (recentIdsShown.has(item.command.id)) continue;
        const bucket = map.get(item.command.category) ?? [];
        bucket.push(toCommandEntry(item, item.command.category));
        map.set(item.command.category, bucket);
      }
      return Array.from(map.entries());
    }

    for (const item of rankedCommands) {
      const bucket = map.get(item.command.category) ?? [];
      bucket.push(toCommandEntry(item, item.command.category));
      map.set(item.command.category, bucket);
    }

    if (capabilityStatuses.tabs === 'granted') {
      const tabMatches = openTabs
        .filter(
          (tab) =>
            tab.title.toLowerCase().includes(clean) || tab.url.toLowerCase().includes(clean),
        )
        .slice(0, 5)
        .map(
          (tab): PaletteEntry => ({
            kind: 'tab',
            id: `tab:${tab.id}`,
            title: tab.title,
            description: tab.url,
            group: 'Open Tabs',
            tab,
          }),
        );
      if (tabMatches.length > 0) {
        map.set('Open Tabs', tabMatches);
      }
    }

    if (capabilityStatuses.bookmarks === 'granted' && bookmarks.length > 0) {
      map.set(
        'Browser Bookmarks',
        bookmarks.slice(0, 4).map(
          (bm): PaletteEntry => ({
            kind: 'bookmark',
            id: `bm:${bm.id}`,
            title: bm.title,
            description: getHostnameLabel(bm.url),
            group: 'Browser Bookmarks',
            bookmark: bm,
          }),
        ),
      );
    }

    return Array.from(map.entries());
  }, [
    mode,
    query,
    openTabs,
    bookmarks,
    rankedCommands,
    recentSet,
    capabilityStatuses.tabs,
    capabilityStatuses.bookmarks,
  ]);

  const flatItems = useMemo(() => grouped.flatMap(([, items]) => items), [grouped]);

  useEffect(() => {
    if (selectedIndex >= flatItems.length) {
      setSelectedIndex(Math.max(0, flatItems.length - 1));
    }
  }, [flatItems.length, selectedIndex]);

  const executeEntry = async (entry: PaletteEntry | undefined) => {
    if (!entry) return;

    if (entry.kind === 'tab') {
      setExecutingId(entry.id);
      try {
        await tabsAdapter.focusTab(entry.tab.id, entry.tab.windowId);
        if (!standalone) {
          onClose();
        } else {
          window.close();
        }
      } finally {
        setExecutingId(null);
      }
      return;
    }

    if (entry.kind === 'bookmark') {
      setExecutingId(entry.id);
      try {
        await browserRuntime.navigateCurrentTab(entry.bookmark.url, openLinksInNewTab || standalone);
        if (!standalone) {
          onClose();
        } else {
          window.close();
        }
      } finally {
        setExecutingId(null);
      }
      return;
    }

    if (entry.needsPermission) {
      setPendingPermission({
        capability: entry.needsPermission,
        targetCommand: entry.command,
      });
      setPermissionMessage(null);
      return;
    }

    setExecutingId(entry.id);
    try {
      await entry.command.execute();
      if (entry.available) {
        await onExecuteCommand(entry.command.id);
      }
      if (entry.command.keepsPaletteOpen) {
        setQuery('');
        setSelectedIndex(0);
      } else if (!standalone) {
        onClose();
      }
    } finally {
      setExecutingId(null);
    }
  };

  const handleGrantPendingPermission = async () => {
    if (!pendingPermission) return;
    const { capability, targetCommand } = pendingPermission;
    const status = await permissionService.requestCapability(capability);
    await onRefreshPermissions?.();

    if (status === 'granted') {
      setPendingPermission(null);
      setPermissionMessage(null);
      await targetCommand.execute();
      await onExecuteCommand(targetCommand.id);
      if (targetCommand.keepsPaletteOpen) {
        setQuery('');
        setSelectedIndex(0);
        inputRef.current?.focus();
      } else if (!standalone) {
        onClose();
      }
    } else {
      setPermissionMessage(
        `Permission for "${capability}" was not granted. You can enable it anytime in Settings → Privacy & Data.`,
      );
    }
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Backspace' && !query && mode !== 'commands') {
      event.preventDefault();
      setMode('commands');
      setSelectedIndex(0);
      return;
    }

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (flatItems.length === 0) return;
      setSelectedIndex((prev) => (prev + 1) % flatItems.length);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      if (flatItems.length === 0) return;
      setSelectedIndex((prev) => (prev - 1 + flatItems.length) % flatItems.length);
    } else if (event.key === 'Enter') {
      event.preventDefault();
      void executeEntry(flatItems[selectedIndex]);
    } else if (event.key === 'Escape') {
      event.preventDefault();
      if (pendingPermission) {
        setPendingPermission(null);
        return;
      }
      if (mode !== 'commands') {
        setMode('commands');
        setQuery('');
        return;
      }
      onClose();
    }
  };

  const descriptor = pendingPermission
    ? permissionService.getDescriptor(pendingPermission.capability)
    : undefined;

  const content = (
    <div className={styles.container} onKeyDown={handleKeyDown}>
      <div className={styles.inputRow}>
        {mode !== 'commands' ? (
          <button
            type="button"
            className={styles.modeChip}
            onClick={() => {
              setMode('commands');
              setQuery('');
              inputRef.current?.focus();
            }}
            title="Return to all commands (Backspace)"
          >
            <ArrowLeft size={12} />
            <span>{mode === 'tabs' ? 'Open Tabs' : 'Bookmarks'}</span>
          </button>
        ) : (
          <Search size={16} className={styles.searchIcon} aria-hidden="true" />
        )}

        <input
          ref={inputRef}
          type="text"
          className={styles.input}
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setSelectedIndex(0);
          }}
          placeholder={
            mode === 'tabs'
              ? 'Filter open tabs by title or URL...'
              : mode === 'bookmarks'
                ? 'Search browser bookmarks...'
                : 'Type a command, open tab, bookmark, workspace, or setting...'
          }
          aria-label="Command palette search"
          autoFocus
        />
        <kbd className={styles.kbd}>Esc</kbd>
      </div>

      {pendingPermission && (
        <div className={styles.permissionBanner} role="region" aria-label="Permission request">
          <div className={styles.permissionText}>
            <strong>
              <ShieldCheck size={14} style={{ verticalAlign: 'text-bottom', marginRight: '6px' }} />
              {descriptor?.label ?? pendingPermission.capability} permission required
            </strong>
            <p>{descriptor?.explanation}</p>
            {permissionMessage && <p className={styles.permissionErr}>{permissionMessage}</p>}
          </div>
          <div className={styles.permissionActions}>
            <Button variant="primary" size="sm" onClick={() => void handleGrantPendingPermission()}>
              Grant Access
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setPendingPermission(null);
                setPermissionMessage(null);
              }}
            >
              Cancel
            </Button>
          </div>
        </div>
      )}

      <div className={styles.results} role="listbox" aria-label="Commands">
        {loadingLive && flatItems.length === 0 ? (
          <div className={styles.emptyState}>
            <p className={styles.emptyTitle}>Loading browser items...</p>
          </div>
        ) : flatItems.length === 0 ? (
          <div className={styles.emptyState}>
            <Command size={22} className={styles.emptyIcon} />
            <p className={styles.emptyTitle}>
              {mode === 'tabs'
                ? 'No matching open tabs'
                : mode === 'bookmarks'
                  ? 'No matching bookmarks'
                  : 'No matching commands'}
            </p>
            <p className={styles.emptyText}>
              {mode !== 'commands'
                ? 'Try a different keyword or press Backspace to return to commands.'
                : 'Try searching for a workspace, theme, search provider, or settings category.'}
            </p>
          </div>
        ) : (
          grouped.map(([groupName, items]) => (
            <div key={groupName} className={styles.group}>
              <div className={styles.groupHeader}>{groupName}</div>
              {items.map((item) => {
                const flatIndex = flatItems.findIndex((entry) => entry.id === item.id);
                const isSelected = flatIndex === selectedIndex;
                const segments = splitHighlightSegments(item.title, query);
                const isLoading = executingId === item.id;
                const isUnavailable = item.kind === 'command' && !item.available;

                return (
                  <button
                    key={item.id}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    className={`${styles.item} ${isSelected ? styles.selected : ''} ${
                      isUnavailable ? styles.unavailable : ''
                    }`.trim()}
                    onMouseEnter={() => setSelectedIndex(flatIndex)}
                    onClick={() => void executeEntry(item)}
                  >
                    <div className={styles.itemMain}>
                      <div className={styles.itemTitleRow}>
                        {item.kind === 'tab' && <Globe size={13} color="var(--text-muted)" />}
                        {item.kind === 'bookmark' && <Bookmark size={13} color="var(--text-muted)" />}
                        <span className={styles.itemTitle}>
                          {segments.map((seg, idx) =>
                            seg.matched ? (
                              <mark key={idx} className={styles.highlight}>
                                {seg.text}
                              </mark>
                            ) : (
                              <span key={idx}>{seg.text}</span>
                            ),
                          )}
                        </span>
                        {item.kind === 'command' && !item.available && (
                          <Badge tone="muted" title={item.unavailableReason}>
                            <Lock size={10} />
                            {item.needsPermission ? 'Permission' : 'Unavailable'}
                          </Badge>
                        )}
                        {item.kind === 'tab' && item.tab.active && (
                          <Badge tone="accent">Active</Badge>
                        )}
                      </div>
                      <span className={styles.itemDesc}>
                        {isLoading
                          ? 'Executing...'
                          : item.kind === 'command' && !item.available
                            ? item.unavailableReason ?? item.description
                            : item.description}
                      </span>
                    </div>

                    {item.kind === 'command' && item.shortcut && (
                      <kbd className={styles.kbd}>{item.shortcut}</kbd>
                    )}
                  </button>
                );
              })}
            </div>
          ))
        )}
      </div>

      <div className={styles.footer}>
        <span>
          <kbd className={styles.kbd}>↑↓</kbd> Navigate
        </span>
        <span>
          <kbd className={styles.kbd}>Enter</kbd> Execute
        </span>
        <span>
          <kbd className={styles.kbd}>Esc</kbd> {mode !== 'commands' ? 'Back' : 'Close'}
        </span>
      </div>
    </div>
  );

  if (standalone) {
    return <div className={styles.standaloneShell}>{content}</div>;
  }

  return (
    <Modal open={open} onClose={onClose} title="Command Palette" hideHeader width="lg">
      {content}
    </Modal>
  );
}
