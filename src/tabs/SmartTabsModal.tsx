import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CopyMinus,
  Download,
  ExternalLink,
  FolderPlus,
  Layers,
  Pencil,
  RefreshCw,
  Save,
  Trash2,
} from 'lucide-react';
import { selectActiveProfile, useBraveOSStore } from '@/src/app/store';
import { tabsAdapter, type BrowserTabSummary } from '@/src/browser/tabs';
import { Badge } from '@/src/components/Badge';
import { Button } from '@/src/components/Button';
import { Modal } from '@/src/components/Modal';
import { permissionService } from '@/src/permissions/service';
import {
  buildSessionsExport,
  LARGE_SESSION_THRESHOLD,
  parseSessionsImport,
  sanitizeSessionTabs,
} from '@/src/sessions/service';
import { getHostnameLabel } from '@/src/shared/url';
import type { OptionalCapability, PermissionStatus, SavedSession } from '@/src/types/state';
import { findDuplicateTabGroups } from './duplicates';
import { isTabInactive, suggestDomainTabGroups } from './grouping';
import styles from './SmartTabsModal.module.css';

export type SmartTabsView = 'overview' | 'duplicates' | 'sessions';

interface SmartTabsModalProps {
  open: boolean;
  initialView?: SmartTabsView;
  capabilityStatuses: Partial<Record<OptionalCapability, PermissionStatus>>;
  onRefreshPermissions: () => Promise<void>;
  onClose: () => void;
}

export function SmartTabsModal({
  open,
  initialView = 'overview',
  capabilityStatuses,
  onRefreshPermissions,
  onClose,
}: SmartTabsModalProps) {
  const { state, saveSession, renameSession, deleteSession, importSessions } = useBraveOSStore();
  const activeProfile = selectActiveProfile(state);

  const [view, setView] = useState<SmartTabsView>(initialView);
  const [tabs, setTabs] = useState<BrowserTabSummary[]>([]);
  const [loadingTabs, setLoadingTabs] = useState(false);
  const [tabQuery, setTabQuery] = useState('');
  const [tabFilter, setTabFilter] = useState<'all' | 'inactive' | 'current'>('all');
  const [selectedTabIds, setSelectedTabIds] = useState<Set<number>>(new Set());
  const [groupTitle, setGroupTitle] = useState('');

  const [sessionName, setSessionName] = useState('');
  const [sessionProfileId, setSessionProfileId] = useState(activeProfile.id);
  const [sessionScope, setSessionScope] = useState<'workspace' | 'all'>('all');
  const [editingSessionId, setEditingSessionId] = useState<string | null>(null);
  const [editingSessionName, setEditingSessionName] = useState('');
  const [pendingRestore, setPendingRestore] = useState<{
    session: SavedSession;
    inNewWindow: boolean;
  } | null>(null);
  const [sessionImportText, setSessionImportText] = useState('');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const tabsGranted = capabilityStatuses.tabs === 'granted';
  const tabGroupsGranted = capabilityStatuses.tabGroups === 'granted';

  const loadTabs = useCallback(async () => {
    if (!tabsGranted) {
      setTabs([]);
      return;
    }
    setLoadingTabs(true);
    try {
      const list = await tabsAdapter.queryOpenTabs(tabFilter === 'current');
      setTabs(list);
    } finally {
      setLoadingTabs(false);
    }
  }, [tabsGranted, tabFilter]);

  useEffect(() => {
    if (open) {
      setView(initialView);
      setSessionProfileId(activeProfile.id);
      setStatusMessage(null);
      setPendingRestore(null);
      setSelectedTabIds(new Set());
      void loadTabs();
    }
  }, [open, initialView, activeProfile.id, loadTabs]);

  const nowMs = Date.now();

  const filteredTabs = useMemo(() => {
    const q = tabQuery.trim().toLowerCase();
    return tabs.filter((tab) => {
      if (tabFilter === 'inactive' && !isTabInactive(tab, nowMs, 30)) {
        return false;
      }
      if (!q) return true;
      return tab.title.toLowerCase().includes(q) || tab.url.toLowerCase().includes(q);
    });
  }, [tabs, tabQuery, tabFilter, nowMs]);

  const duplicateGroups = useMemo(() => findDuplicateTabGroups(tabs), [tabs]);
  const suggestedGroups = useMemo(() => suggestDomainTabGroups(tabs, 2), [tabs]);

  const visibleSessions = useMemo(() => {
    if (sessionScope === 'workspace') {
      return state.savedSessions.filter((s) => s.profileId === state.activeProfileId);
    }
    return state.savedSessions;
  }, [state.savedSessions, sessionScope, state.activeProfileId]);

  const handleRequestPermission = async (cap: OptionalCapability) => {
    const result = await permissionService.requestCapability(cap);
    await onRefreshPermissions();
    if (result === 'granted') {
      setStatusMessage(`Granted "${cap}" permission locally.`);
    } else {
      setStatusMessage(`Permission "${cap}" was not granted.`);
    }
  };

  const toggleSelectTab = (tabId: number) => {
    setSelectedTabIds((prev) => {
      const next = new Set(prev);
      if (next.has(tabId)) {
        next.delete(tabId);
      } else {
        next.add(tabId);
      }
      return next;
    });
  };

  const handleGroupSelected = async () => {
    const ids = Array.from(selectedTabIds);
    if (ids.length === 0) return;
    if (!tabGroupsGranted) {
      const result = await permissionService.requestCapability('tabGroups');
      await onRefreshPermissions();
      if (result !== 'granted') {
        setStatusMessage('Optional "tabGroups" permission is required to create native tab groups.');
        return;
      }
    }
    const createdId = await tabsAdapter.createTabGroup(ids, groupTitle || 'Workspace');
    if (createdId !== null) {
      setSelectedTabIds(new Set());
      setGroupTitle('');
      setStatusMessage(`Grouped ${ids.length} tabs into a native Brave tab group.`);
      await loadTabs();
    } else {
      setStatusMessage('Native tab grouping is unavailable in this browser context.');
    }
  };

  const handleApplySuggestedGroup = async (domainTitle: string, tabIds: number[]) => {
    if (!tabGroupsGranted) {
      const result = await permissionService.requestCapability('tabGroups');
      await onRefreshPermissions();
      if (result !== 'granted') {
        setStatusMessage('Grant optional "tabGroups" permission to create native tab groups.');
        return;
      }
    }
    const groupId = await tabsAdapter.createTabGroup(tabIds, domainTitle);
    if (groupId !== null) {
      setStatusMessage(`Created "${domainTitle}" tab group (${tabIds.length} tabs).`);
      await loadTabs();
    } else {
      setStatusMessage('Native tab grouping is unavailable in this browser context.');
    }
  };

  const handleCloseTabs = async (tabIds: number[]) => {
    const ok = await tabsAdapter.closeTabs(tabIds);
    if (ok) {
      setStatusMessage(`Closed ${tabIds.length} duplicate ${tabIds.length === 1 ? 'tab' : 'tabs'}.`);
      await loadTabs();
    }
  };

  const handleSaveCurrentWindow = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!tabsGranted) {
      setStatusMessage('Grant "Open Tabs" permission before capturing window tabs.');
      return;
    }
    const currentTabs = await tabsAdapter.queryOpenTabs(true);
    const { tabs: cleanTabs, excludedCount } = sanitizeSessionTabs(currentTabs);
    if (cleanTabs.length === 0) {
      setStatusMessage(
        'No external http/https tabs found in the current window (internal pages are excluded).',
      );
      return;
    }
    const fallbackName = `${activeProfile.name} · ${new Date().toLocaleDateString()}`;
    await saveSession(sessionName.trim() || fallbackName, cleanTabs, sessionProfileId);
    setSessionName('');
    setStatusMessage(
      excludedCount > 0
        ? `Saved ${cleanTabs.length} tabs (${excludedCount} internal browser pages excluded).`
        : `Saved ${cleanTabs.length} tabs to session.`,
    );
  };

  const executeRestore = async (session: SavedSession, inNewWindow: boolean) => {
    const ok = await tabsAdapter.openTabsBatch(session.tabs, inNewWindow);
    setPendingRestore(null);
    if (ok) {
      setStatusMessage(`Restored "${session.name}" (${session.tabs.length} tabs).`);
    } else {
      setStatusMessage('Could not restore tabs in this environment.');
    }
  };

  const triggerRestore = (session: SavedSession, inNewWindow: boolean) => {
    if (session.tabs.length >= LARGE_SESSION_THRESHOLD) {
      setPendingRestore({ session, inNewWindow });
      return;
    }
    void executeRestore(session, inNewWindow);
  };

  const handleExportSessions = () => {
    const payload = buildSessionsExport(state.savedSessions);
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `braveos-sessions-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusMessage('Exported saved sessions JSON locally.');
  };

  const handleImportSessions = async () => {
    if (!sessionImportText.trim()) return;
    try {
      const parsed = parseSessionsImport(sessionImportText, state.activeProfileId);
      if (parsed.length === 0) {
        setStatusMessage('No restorable sessions found in the imported payload.');
        return;
      }
      await importSessions(parsed);
      setSessionImportText('');
      setStatusMessage(`Imported ${parsed.length} session(s) cleanly.`);
    } catch (err) {
      setStatusMessage(err instanceof Error ? err.message : 'Invalid sessions JSON.');
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Smart Tabs & Sessions"
      subtitle="Search tabs, review duplicates, create native tab groups, and restore sessions."
      width="xl"
    >
      <div className={styles.shell}>
        <div className={styles.tabBar}>
          <div className={styles.tabs} role="tablist" aria-label="Smart Tabs views">
            <button
              type="button"
              role="tab"
              aria-selected={view === 'overview'}
              className={`${styles.tabBtn} ${view === 'overview' ? styles.tabBtnActive : ''}`}
              onClick={() => setView('overview')}
            >
              <Layers size={13} />
              Open Tabs ({tabs.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={view === 'duplicates'}
              className={`${styles.tabBtn} ${view === 'duplicates' ? styles.tabBtnActive : ''}`}
              onClick={() => setView('duplicates')}
            >
              <CopyMinus size={13} />
              Duplicates ({duplicateGroups.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={view === 'sessions'}
              className={`${styles.tabBtn} ${view === 'sessions' ? styles.tabBtnActive : ''}`}
              onClick={() => setView('sessions')}
            >
              <Save size={13} />
              Saved Sessions ({state.savedSessions.length})
            </button>
          </div>

          {tabsGranted && view !== 'sessions' && (
            <Button size="sm" variant="secondary" onClick={() => void loadTabs()}>
              <RefreshCw size={12} />
              Refresh
            </Button>
          )}
        </div>

        <div className={styles.body}>
          {statusMessage && <div className={styles.notice}>{statusMessage}</div>}

          {!tabsGranted && view !== 'sessions' && (
            <div className={styles.notice}>
              <span>
                Grant optional <strong>Open Tabs</strong> permission so BraveOS can read open tab
                titles and URLs locally for overview, duplicate review, and grouping.
              </span>
              <Button
                variant="primary"
                size="sm"
                onClick={() => void handleRequestPermission('tabs')}
              >
                Grant Open Tabs Access
              </Button>
            </div>
          )}

          {view === 'overview' && tabsGranted && (
            <>
              <div className={styles.toolbar}>
                <input
                  type="text"
                  className={styles.input}
                  value={tabQuery}
                  onChange={(e) => setTabQuery(e.target.value)}
                  placeholder="Search open tabs by title or URL..."
                  aria-label="Filter open tabs"
                />
                <select
                  className={styles.select}
                  value={tabFilter}
                  onChange={(e) =>
                    setTabFilter(e.target.value as 'all' | 'inactive' | 'current')
                  }
                  aria-label="Tab filter"
                >
                  <option value="all">All windows</option>
                  <option value="current">Current window</option>
                  <option value="inactive">Inactive (&gt;30m)</option>
                </select>
              </div>

              {selectedTabIds.size > 0 && (
                <div className={styles.toolbar}>
                  <input
                    type="text"
                    className={styles.input}
                    value={groupTitle}
                    onChange={(e) => setGroupTitle(e.target.value)}
                    placeholder="Group title (e.g. Research)"
                    aria-label="New tab group title"
                  />
                  <Button variant="primary" size="sm" onClick={() => void handleGroupSelected()}>
                    <FolderPlus size={13} />
                    Group {selectedTabIds.size} selected
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setSelectedTabIds(new Set())}
                  >
                    Clear
                  </Button>
                </div>
              )}

              {suggestedGroups.length > 0 && (
                <div className={styles.groupBox}>
                  <div className={styles.sectionHeading}>
                    Suggested Domain Groups (explicit confirmation required)
                  </div>
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    {suggestedGroups.map((sg) => (
                      <Button
                        key={sg.domain}
                        size="sm"
                        variant="secondary"
                        onClick={() =>
                          void handleApplySuggestedGroup(
                            sg.suggestedTitle,
                            sg.tabs.map((t) => t.id),
                          )
                        }
                      >
                        <FolderPlus size={12} />
                        Group {sg.tabs.length} {sg.domain} tabs
                      </Button>
                    ))}
                  </div>
                </div>
              )}

              {loadingTabs ? (
                <div className={styles.empty}>Loading open tabs...</div>
              ) : filteredTabs.length === 0 ? (
                <div className={styles.empty}>No open tabs match the current filter.</div>
              ) : (
                <ul className={styles.list}>
                  {filteredTabs.map((tab) => {
                    const inactive = isTabInactive(tab, nowMs, 30);
                    return (
                      <li key={tab.id} className={styles.row}>
                        <input
                          type="checkbox"
                          checked={selectedTabIds.has(tab.id)}
                          onChange={() => toggleSelectTab(tab.id)}
                          aria-label={`Select ${tab.title}`}
                        />
                        <div className={styles.rowMain}>
                          <div className={styles.rowTitle}>
                            <span className={styles.rowTitleText}>{tab.title}</span>
                            {tab.active && <Badge tone="accent">Active</Badge>}
                            {tab.pinned && <Badge>Pinned</Badge>}
                            {tab.groupId !== -1 && <Badge>Grouped</Badge>}
                            {inactive && <Badge tone="muted">Inactive</Badge>}
                          </div>
                          <span className={styles.rowSub}>{tab.url || 'Browser page'}</span>
                        </div>
                        <div className={styles.rowActions}>
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => {
                              void tabsAdapter.focusTab(tab.id, tab.windowId);
                              onClose();
                            }}
                          >
                            Switch
                          </Button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </>
          )}

          {view === 'duplicates' && tabsGranted && (
            <>
              <div className={styles.notice}>
                BraveOS uses conservative URL normalization (preserving query parameters) and never
                closes tabs automatically. Review duplicates before closing.
              </div>

              {duplicateGroups.length === 0 ? (
                <div className={styles.empty}>No duplicate tabs detected across open windows.</div>
              ) : (
                duplicateGroups.map((group) => (
                  <div key={group.normalizedUrl} className={styles.groupBox}>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '8px',
                        flexWrap: 'wrap',
                      }}
                    >
                      <div style={{ minWidth: 0, flex: 1 }}>
                        <div className={styles.rowTitleText} style={{ fontWeight: 600 }}>
                          {group.keepTab.title}
                        </div>
                        <div className={styles.rowSub}>{group.displayUrl}</div>
                      </div>
                      <Button
                        size="sm"
                        variant="danger"
                        onClick={() =>
                          void handleCloseTabs(group.duplicateTabs.map((t) => t.id))
                        }
                      >
                        Close {group.duplicateTabs.length} duplicate
                        {group.duplicateTabs.length === 1 ? '' : 's'}
                      </Button>
                    </div>

                    <ul className={styles.list}>
                      <li className={styles.row}>
                        <div className={styles.rowMain}>
                          <div className={styles.rowTitle}>
                            <span>{group.keepTab.title}</span>
                            <Badge tone="accent">Keep</Badge>
                          </div>
                          <span className={styles.rowSub}>Window #{group.keepTab.windowId}</span>
                        </div>
                      </li>
                      {group.duplicateTabs.map((dup) => (
                        <li key={dup.id} className={styles.row}>
                          <div className={styles.rowMain}>
                            <div className={styles.rowTitle}>
                              <span>{dup.title}</span>
                              <Badge tone="muted">Duplicate</Badge>
                            </div>
                            <span className={styles.rowSub}>Window #{dup.windowId}</span>
                          </div>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => void handleCloseTabs([dup.id])}
                            aria-label={`Close duplicate ${dup.title}`}
                          >
                            <Trash2 size={13} />
                          </Button>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))
              )}
            </>
          )}

          {view === 'sessions' && (
            <>
              {!tabsGranted && (
                <div className={styles.notice}>
                  <span>
                    Grant <strong>Open Tabs</strong> permission to save tabs from your current
                    window. You can still inspect, import, export, or restore saved sessions below.
                  </span>
                  <Button
                    size="sm"
                    variant="primary"
                    onClick={() => void handleRequestPermission('tabs')}
                  >
                    Grant Open Tabs Access
                  </Button>
                </div>
              )}

              <form className={styles.toolbar} onSubmit={(e) => void handleSaveCurrentWindow(e)}>
                <input
                  type="text"
                  className={styles.input}
                  value={sessionName}
                  onChange={(e) => setSessionName(e.target.value)}
                  placeholder="Session name (e.g. Sprint Planning)"
                  aria-label="New session name"
                />
                <select
                  className={styles.select}
                  value={sessionProfileId}
                  onChange={(e) => setSessionProfileId(e.target.value)}
                  aria-label="Workspace for saved session"
                >
                  {state.profiles.map((p) => (
                    <option key={p.id} value={p.id}>
                      Workspace: {p.name}
                    </option>
                  ))}
                </select>
                <Button type="submit" variant="primary" size="md" disabled={!tabsGranted}>
                  <Save size={14} />
                  Save Current Window
                </Button>
              </form>

              {pendingRestore && (
                <div className={styles.confirmBox} role="alertdialog" aria-label="Confirm session restore">
                  <span style={{ fontSize: '12.5px' }}>
                    Restore <strong>{pendingRestore.session.name}</strong>? This will open{' '}
                    <strong>{pendingRestore.session.tabs.length}</strong> tabs.
                  </span>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <Button
                      size="sm"
                      variant="primary"
                      onClick={() =>
                        void executeRestore(pendingRestore.session, pendingRestore.inNewWindow)
                      }
                    >
                      Open {pendingRestore.session.tabs.length} tabs
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => setPendingRestore(null)}>
                      Cancel
                    </Button>
                  </div>
                </div>
              )}

              <div className={styles.toolbar} style={{ justifyContent: 'space-between' }}>
                <select
                  className={styles.select}
                  value={sessionScope}
                  onChange={(e) => setSessionScope(e.target.value as 'workspace' | 'all')}
                  aria-label="Filter saved sessions by workspace"
                >
                  <option value="all">All workspaces ({state.savedSessions.length})</option>
                  <option value="workspace">Active workspace ({activeProfile.name})</option>
                </select>
                {state.savedSessions.length > 0 && (
                  <Button size="sm" variant="secondary" onClick={handleExportSessions}>
                    <Download size={13} />
                    Export Sessions JSON (contains URLs)
                  </Button>
                )}
              </div>

              {visibleSessions.length === 0 ? (
                <div className={styles.empty}>
                  No saved sessions yet. Save your current window&apos;s external tabs above or
                  import a sessions JSON file.
                </div>
              ) : (
                <ul className={styles.list}>
                  {visibleSessions.map((session) => {
                    const wsName =
                      state.profiles.find((p) => p.id === session.profileId)?.name ?? 'General';
                    const previewDomains = Array.from(
                      new Set(session.tabs.map((t) => getHostnameLabel(t.url))),
                    ).slice(0, 3);

                    return (
                      <li key={session.id} className={styles.row}>
                        <div className={styles.rowMain}>
                          {editingSessionId === session.id ? (
                            <input
                              type="text"
                              className={styles.input}
                              value={editingSessionName}
                              autoFocus
                              onChange={(e) => setEditingSessionName(e.target.value)}
                              onBlur={() => {
                                if (editingSessionName.trim()) {
                                  void renameSession(session.id, editingSessionName);
                                }
                                setEditingSessionId(null);
                              }}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' && editingSessionName.trim()) {
                                  void renameSession(session.id, editingSessionName);
                                  setEditingSessionId(null);
                                }
                                if (e.key === 'Escape') setEditingSessionId(null);
                              }}
                            />
                          ) : (
                            <>
                              <div className={styles.rowTitle}>
                                <span className={styles.rowTitleText}>{session.name}</span>
                                <Badge>{wsName}</Badge>
                                <Badge>{session.tabs.length} tabs</Badge>
                              </div>
                              <span className={styles.rowSub}>
                                {previewDomains.join(', ')} · Saved{' '}
                                {new Date(session.createdAt).toLocaleDateString()}
                              </span>
                            </>
                          )}
                        </div>
                        <div className={styles.rowActions}>
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => triggerRestore(session, true)}
                            title="Restore in a new Brave window"
                          >
                            <ExternalLink size={12} />
                            New window
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => triggerRestore(session, false)}
                          >
                            Current
                          </Button>
                          <button
                            type="button"
                            className={styles.tabBtn}
                            onClick={() => {
                              setEditingSessionId(session.id);
                              setEditingSessionName(session.name);
                            }}
                            aria-label={`Rename ${session.name}`}
                          >
                            <Pencil size={13} />
                          </button>
                          <button
                            type="button"
                            className={styles.tabBtn}
                            onClick={() => void deleteSession(session.id)}
                            aria-label={`Delete ${session.name}`}
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}

              <div className={styles.groupBox}>
                <div className={styles.sectionHeading}>Import Sessions JSON</div>
                <textarea
                  className={styles.textarea}
                  value={sessionImportText}
                  onChange={(e) => setSessionImportText(e.target.value)}
                  placeholder="Paste exported BraveOS sessions JSON..."
                  aria-label="Import sessions JSON"
                />
                <div>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => void handleImportSessions()}
                  >
                    Validate & Import Sessions
                  </Button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </Modal>
  );
}
