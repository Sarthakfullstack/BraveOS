import { useEffect, useMemo, useState } from 'react';
import {
  Bell,
  Clock,
  Download,
  Globe,
  Info,
  Keyboard,
  Layers,
  LayoutGrid,
  Palette,
  Search,
  Settings,
  Shield,
  Sliders,
} from 'lucide-react';
import { selectActiveProfile, useBraveOSStore } from '@/src/app/store';
import { browserRuntime } from '@/src/browser/runtime';
import { Badge } from '@/src/components/Badge';
import { Button } from '@/src/components/Button';
import { Modal } from '@/src/components/Modal';
import { Toggle } from '@/src/components/Toggle';
import { OPTIONAL_CAPABILITIES, permissionService } from '@/src/permissions/service';
import { SEARCH_PROVIDER_LIST } from '@/src/search/providers';
import { storageRepository } from '@/src/storage/repository';
import type { OptionalCapability, PermissionStatus, SearchProviderId, ThemeMode } from '@/src/types/state';
import styles from './SettingsModal.module.css';

export type SettingsCategoryId =
  | 'general'
  | 'appearance'
  | 'dashboard'
  | 'search'
  | 'tabs'
  | 'workspaces'
  | 'productivity'
  | 'websites'
  | 'shortcuts'
  | 'notifications'
  | 'privacy'
  | 'backup'
  | 'about';

interface CategoryMeta {
  id: SettingsCategoryId;
  label: string;
  keywords: string;
  icon: typeof Settings;
}

const CATEGORIES: CategoryMeta[] = [
  { id: 'general', label: 'General', keywords: 'name links clock seconds', icon: Settings },
  { id: 'appearance', label: 'Appearance', keywords: 'theme dark light system motion density', icon: Palette },
  { id: 'dashboard', label: 'Dashboard', keywords: 'widgets greeting recent layout reset', icon: LayoutGrid },
  { id: 'search', label: 'Search', keywords: 'provider prefix history suggestions brave google', icon: Search },
  { id: 'tabs', label: 'Tabs & Sessions', keywords: 'duplicate tab groups sessions', icon: Sliders },
  { id: 'workspaces', label: 'Workspaces', keywords: 'profiles preset general study gaming dev', icon: Layers },
  { id: 'productivity', label: 'Productivity', keywords: 'pomodoro focus timer break tasks notes', icon: Clock },
  { id: 'websites', label: 'Website Customization', keywords: 'css rules presets', icon: Globe },
  { id: 'shortcuts', label: 'Keyboard Shortcuts', keywords: 'hotkeys command palette ctrl+k alt+shift+p', icon: Keyboard },
  { id: 'notifications', label: 'Notifications', keywords: 'reminders focus alerts', icon: Bell },
  { id: 'privacy', label: 'Privacy & Data', keywords: 'permissions storage telemetry local delete', icon: Shield },
  { id: 'backup', label: 'Import / Export', keywords: 'json backup restore selective export', icon: Download },
  { id: 'about', label: 'About BraveOS', keywords: 'version disclaimer manifest limitations', icon: Info },
];

interface SettingsModalProps {
  open: boolean;
  initialCategory?: SettingsCategoryId;
  onClose: () => void;
  onOpenWidgetCustomizer: () => void;
  onOpenProfileManager: () => void;
  onOpenSmartTabs?: () => void;
  onOpenWebsiteRules?: () => void;
  onPermissionsChanged?: () => Promise<void> | void;
}

export function SettingsModal({
  open,
  initialCategory = 'general',
  onClose,
  onOpenWidgetCustomizer,
  onOpenProfileManager,
  onOpenSmartTabs,
  onOpenWebsiteRules,
  onPermissionsChanged,
}: SettingsModalProps) {
  const {
    state,
    updateSettings,
    setTheme,
    setProfileSearchProvider,
    updateProfileFocusConfig,
    restoreDefaultLayout,
    clearSearchHistory,
    importBackupJson,
    resetAllData,
  } = useBraveOSStore();

  const [activeCategory, setActiveCategory] = useState<SettingsCategoryId>(initialCategory);
  const [filterQuery, setFilterQuery] = useState('');
  const [capabilities, setCapabilities] = useState<
    Partial<Record<OptionalCapability, PermissionStatus>>
  >({});

  // Backup state
  const [includeSettings, setIncludeSettings] = useState(true);
  const [includeProfiles, setIncludeProfiles] = useState(true);
  const [includeTasksAndNotes, setIncludeTasksAndNotes] = useState(true);
  const [includeSessions, setIncludeSessions] = useState(false);
  const [includeWebsiteRules, setIncludeWebsiteRules] = useState(true);
  const [importText, setImportText] = useState('');
  const [backupFeedback, setBackupFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const profile = selectActiveProfile(state);
  const { settings } = state;

  useEffect(() => {
    if (open) {
      setActiveCategory(initialCategory);
      setConfirmReset(false);
      setBackupFeedback(null);
      void permissionService.checkAllCapabilities().then(setCapabilities);
    }
  }, [open, initialCategory]);

  const filteredCategories = useMemo(() => {
    const q = filterQuery.trim().toLowerCase();
    if (!q) return CATEGORIES;
    return CATEGORIES.filter(
      (cat) =>
        cat.label.toLowerCase().includes(q) || cat.keywords.toLowerCase().includes(q),
    );
  }, [filterQuery]);

  const handleDownloadBackup = () => {
    const backup = storageRepository.buildBackup(state, {
      includeSettings,
      includeProfiles,
      includeTasksAndNotes,
      includeSessions,
      includeWebsiteRules,
    });
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `braveos-backup-${new Date().toISOString().slice(0, 10)}.json`;
    anchor.click();
    URL.revokeObjectURL(url);
    setBackupFeedback({ kind: 'ok', text: 'Backup JSON downloaded locally.' });
  };

  const handleImport = async () => {
    if (!importText.trim()) {
      setBackupFeedback({ kind: 'err', text: 'Paste JSON or select a backup file first.' });
      return;
    }
    try {
      await importBackupJson(importText);
      setBackupFeedback({ kind: 'ok', text: 'Backup validated and restored successfully.' });
      setImportText('');
    } catch (err) {
      setBackupFeedback({
        kind: 'err',
        text: err instanceof Error ? err.message : 'Failed to validate backup.',
      });
    }
  };

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setImportText(reader.result);
      }
    };
    reader.readAsText(file);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="BraveOS Settings"
      subtitle={`Active workspace: ${profile.name} · All preferences are stored locally`}
      width="xl"
    >
      <div className={styles.layout}>
        <aside className={styles.sidebar} aria-label="Settings categories">
          <input
            type="text"
            className={styles.searchInput}
            placeholder="Filter settings..."
            value={filterQuery}
            onChange={(e) => setFilterQuery(e.target.value)}
            aria-label="Filter settings categories"
          />
          {filteredCategories.map((cat) => {
            const Icon = cat.icon;
            return (
              <button
                key={cat.id}
                type="button"
                className={`${styles.navBtn} ${
                  activeCategory === cat.id ? styles.navBtnActive : ''
                }`.trim()}
                onClick={() => setActiveCategory(cat.id)}
              >
                <Icon size={14} />
                <span>{cat.label}</span>
              </button>
            );
          })}
        </aside>

        <div className={styles.content}>
          {activeCategory === 'general' && (
            <>
              <div>
                <h3 className={styles.sectionTitle}>General</h3>
                <p className={styles.sectionDesc}>Core greeting, link behavior, and clock display.</p>
              </div>
              <div className={styles.card}>
                <div className={styles.settingRow}>
                  <div className={styles.settingMeta}>
                    <div className={styles.settingLabel}>Display name</div>
                    <div className={styles.settingHint}>Used in your time-sensitive BraveOS Home greeting.</div>
                  </div>
                  <input
                    type="text"
                    className={styles.textInput}
                    value={settings.userName}
                    placeholder="Optional name"
                    onChange={(e) => void updateSettings({ userName: e.target.value })}
                  />
                </div>
                <div className={styles.settingRow}>
                  <div className={styles.settingMeta}>
                    <div className={styles.settingLabel}>24-hour clock</div>
                    <div className={styles.settingHint}>Display time in 24-hour format across hero and top bar.</div>
                  </div>
                  <Toggle
                    checked={settings.use24HourClock}
                    onChange={(val) => void updateSettings({ use24HourClock: val })}
                    label="Use 24-hour clock"
                  />
                </div>
                <div className={styles.settingRow}>
                  <div className={styles.settingMeta}>
                    <div className={styles.settingLabel}>Show seconds</div>
                    <div className={styles.settingHint}>Show live seconds on the central hero clock.</div>
                  </div>
                  <Toggle
                    checked={settings.showSeconds}
                    onChange={(val) => void updateSettings({ showSeconds: val })}
                    label="Show seconds"
                  />
                </div>
                <div className={styles.settingRow}>
                  <div className={styles.settingMeta}>
                    <div className={styles.settingLabel}>Open shortcuts & searches in new tab</div>
                    <div className={styles.settingHint}>Keep BraveOS Home open when launching links.</div>
                  </div>
                  <Toggle
                    checked={settings.openLinksInNewTab}
                    onChange={(val) => void updateSettings({ openLinksInNewTab: val })}
                    label="Open links in new tab"
                  />
                </div>
              </div>
            </>
          )}

          {activeCategory === 'appearance' && (
            <>
              <div>
                <h3 className={styles.sectionTitle}>Appearance</h3>
                <p className={styles.sectionDesc}>Monochrome themes, layout density, and motion.</p>
              </div>
              <div className={styles.card}>
                <div className={styles.themeGrid} role="radiogroup" aria-label="Theme mode">
                  {(['dark', 'light', 'system'] as ThemeMode[]).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      role="radio"
                      aria-checked={settings.theme === mode}
                      className={`${styles.themeOption} ${
                        settings.theme === mode ? styles.themeOptionActive : ''
                      }`.trim()}
                      onClick={() => void setTheme(mode)}
                    >
                      <strong style={{ textTransform: 'capitalize' }}>{mode}</strong>
                      <span style={{ fontSize: '11.5px', color: 'var(--text-muted)' }}>
                        {mode === 'dark'
                          ? 'Void #080808 default'
                          : mode === 'light'
                            ? 'Crisp paper surface'
                            : 'Match Windows OS'}
                      </span>
                    </button>
                  ))}
                </div>
                <div className={styles.settingRow}>
                  <div className={styles.settingMeta}>
                    <div className={styles.settingLabel}>Compact widget density</div>
                    <div className={styles.settingHint}>Tighten spacing between dashboard cards.</div>
                  </div>
                  <Toggle
                    checked={settings.compactDensity}
                    onChange={(val) => void updateSettings({ compactDensity: val })}
                    label="Compact density"
                  />
                </div>
                <div className={styles.settingRow}>
                  <div className={styles.settingMeta}>
                    <div className={styles.settingLabel}>Motion preference</div>
                    <div className={styles.settingHint}>Respect OS prefers-reduced-motion or override locally.</div>
                  </div>
                  <select
                    className={styles.selectInput}
                    value={settings.reducedMotionOverride}
                    onChange={(e) =>
                      void updateSettings({
                        reducedMotionOverride: e.target.value as 'system' | 'reduce' | 'normal',
                      })
                    }
                  >
                    <option value="system">Follow OS</option>
                    <option value="reduce">Reduce motion</option>
                    <option value="normal">Standard subtle transitions</option>
                  </select>
                </div>
              </div>
            </>
          )}

          {activeCategory === 'dashboard' && (
            <>
              <div>
                <h3 className={styles.sectionTitle}>Dashboard</h3>
                <p className={styles.sectionDesc}>Customize hero elements and workspace widgets.</p>
              </div>
              <div className={styles.card}>
                <div className={styles.settingRow}>
                  <div className={styles.settingMeta}>
                    <div className={styles.settingLabel}>Show greeting line</div>
                    <div className={styles.settingHint}>Display time-sensitive greeting above the hero clock.</div>
                  </div>
                  <Toggle
                    checked={settings.showGreeting}
                    onChange={(val) => void updateSettings({ showGreeting: val })}
                    label="Show greeting"
                  />
                </div>
                <div className={styles.settingRow}>
                  <div className={styles.settingMeta}>
                    <div className={styles.settingLabel}>Widget layout & visibility</div>
                    <div className={styles.settingHint}>Enable, reorder, or resize widgets for "{profile.name}".</div>
                  </div>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => {
                      onClose();
                      onOpenWidgetCustomizer();
                    }}
                  >
                    Open Widget Customizer
                  </Button>
                </div>
                <div className={styles.settingRow}>
                  <div className={styles.settingMeta}>
                    <div className={styles.settingLabel}>Restore default widget layout</div>
                    <div className={styles.settingHint}>Reset widget order and sizes for "{profile.name}".</div>
                  </div>
                  <Button size="sm" variant="ghost" onClick={() => void restoreDefaultLayout()}>
                    Restore defaults
                  </Button>
                </div>
              </div>
            </>
          )}

          {activeCategory === 'search' && (
            <>
              <div>
                <h3 className={styles.sectionTitle}>Search</h3>
                <p className={styles.sectionDesc}>
                  Unified search router for workspace "{profile.name}".
                </p>
              </div>
              <div className={styles.card}>
                <div className={styles.settingRow}>
                  <div className={styles.settingMeta}>
                    <div className={styles.settingLabel}>Default search engine ({profile.name})</div>
                    <div className={styles.settingHint}>Used when no prefix shortcut is entered.</div>
                  </div>
                  <select
                    className={styles.selectInput}
                    value={profile.defaultSearchProvider}
                    onChange={(e) =>
                      void setProfileSearchProvider(e.target.value as SearchProviderId)
                    }
                  >
                    {SEARCH_PROVIDER_LIST.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className={styles.settingRow}>
                  <div className={styles.settingMeta}>
                    <div className={styles.settingLabel}>Save recent searches locally</div>
                    <div className={styles.settingHint}>Stored only on this device; never sent to any analytics server.</div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Button size="sm" variant="ghost" onClick={() => void clearSearchHistory()}>
                      Clear ({state.recentSearches.length})
                    </Button>
                    <Toggle
                      checked={settings.enableSearchHistory}
                      onChange={(val) => void updateSettings({ enableSearchHistory: val })}
                      label="Enable local search history"
                    />
                  </div>
                </div>
                <div className={styles.settingRow}>
                  <div className={styles.settingMeta}>
                    <div className={styles.settingLabel}>External search suggestions</div>
                    <div className={styles.settingHint}>
                      Disabled by default so keystrokes are never leaked before you press Enter.
                    </div>
                  </div>
                  <Badge>Disabled</Badge>
                </div>
              </div>

              <div className={styles.noticeBox}>
                <strong>Optional address bar keyword:</strong> Type <code>bos</code> followed by a
                space in Brave&apos;s address bar to run BraveOS search prefixes (e.g.{' '}
                <code>bos yt music</code>) or open <code>home</code> / <code>palette</code>. This
                is a Chromium omnibox enhancement and does not replace Brave&apos;s native address
                bar.
              </div>
              <div className={styles.card}>
                <table className={styles.table}>
                  <thead>
                    <tr>
                      <th>Provider</th>
                      <th>Prefixes</th>
                      <th>Example</th>
                    </tr>
                  </thead>
                  <tbody>
                    {SEARCH_PROVIDER_LIST.map((p) => (
                      <tr key={p.id}>
                        <td>{p.name}</td>
                        <td>
                          <code>{p.prefixes.join(', ')}</code>
                        </td>
                        <td style={{ color: 'var(--text-muted)' }}>{p.placeholderHint}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {activeCategory === 'tabs' && (
            <>
              <div>
                <h3 className={styles.sectionTitle}>Tabs & Sessions</h3>
                <p className={styles.sectionDesc}>
                  Smart Tab Management — open tab overview, duplicate review, native tab groups, and
                  saved sessions.
                </p>
              </div>
              <div className={styles.noticeBox}>
                BraveOS requests optional <code>tabs</code> and <code>tabGroups</code> permissions
                only when you enable these tools. Duplicate review and grouping always require your
                explicit confirmation—BraveOS never silently closes or reorganizes tabs, and never
                claims artificial RAM optimization.
              </div>
              {onOpenSmartTabs && (
                <div>
                  <Button
                    variant="primary"
                    onClick={() => {
                      onClose();
                      onOpenSmartTabs();
                    }}
                  >
                    Open Smart Tabs & Sessions
                  </Button>
                </div>
              )}
            </>
          )}

          {activeCategory === 'workspaces' && (
            <>
              <div>
                <h3 className={styles.sectionTitle}>Workspaces</h3>
                <p className={styles.sectionDesc}>
                  Local BraveOS layouts ({state.profiles.length} profiles configured).
                </p>
              </div>
              <div className={styles.noticeBox}>
                BraveOS Workspaces customize your shortcuts, widgets, tasks, notes, and search
                defaults inside the extension. They do not alter or replace Brave browser user
                profiles.
              </div>
              <div>
                <Button
                  variant="primary"
                  onClick={() => {
                    onClose();
                    onOpenProfileManager();
                  }}
                >
                  Open Workspace Manager
                </Button>
              </div>
            </>
          )}

          {activeCategory === 'productivity' && (
            <>
              <div>
                <h3 className={styles.sectionTitle}>Productivity</h3>
                <p className={styles.sectionDesc}>
                  Focus timer durations for workspace "{profile.name}".
                </p>
              </div>
              <div className={styles.card}>
                <div className={styles.settingRow}>
                  <div className={styles.settingMeta}>
                    <div className={styles.settingLabel}>Focus duration (minutes)</div>
                  </div>
                  <input
                    type="number"
                    min={1}
                    max={180}
                    className={styles.numberInput}
                    value={profile.focusMinutes}
                    onChange={(e) =>
                      void updateProfileFocusConfig({
                        focusMinutes: Math.max(1, Math.min(180, Number(e.target.value) || 25)),
                      })
                    }
                  />
                </div>
                <div className={styles.settingRow}>
                  <div className={styles.settingMeta}>
                    <div className={styles.settingLabel}>Short break (minutes)</div>
                  </div>
                  <input
                    type="number"
                    min={1}
                    max={60}
                    className={styles.numberInput}
                    value={profile.shortBreakMinutes}
                    onChange={(e) =>
                      void updateProfileFocusConfig({
                        shortBreakMinutes: Math.max(1, Math.min(60, Number(e.target.value) || 5)),
                      })
                    }
                  />
                </div>
                <div className={styles.settingRow}>
                  <div className={styles.settingMeta}>
                    <div className={styles.settingLabel}>Long break (minutes)</div>
                  </div>
                  <input
                    type="number"
                    min={1}
                    max={90}
                    className={styles.numberInput}
                    value={profile.longBreakMinutes}
                    onChange={(e) =>
                      void updateProfileFocusConfig({
                        longBreakMinutes: Math.max(1, Math.min(90, Number(e.target.value) || 15)),
                      })
                    }
                  />
                </div>
                <div className={styles.settingRow}>
                  <div className={styles.settingMeta}>
                    <div className={styles.settingLabel}>Long break interval (focus blocks)</div>
                  </div>
                  <input
                    type="number"
                    min={1}
                    max={12}
                    className={styles.numberInput}
                    value={profile.longBreakInterval}
                    onChange={(e) =>
                      void updateProfileFocusConfig({
                        longBreakInterval: Math.max(1, Math.min(12, Number(e.target.value) || 4)),
                      })
                    }
                  />
                </div>
              </div>
              <div className={styles.noticeBox}>
                Focus Mode displays calm local distraction reminders on BraveOS Home. It does not
                block external websites or interfere with Brave Shields.
              </div>
            </>
          )}

          {activeCategory === 'websites' && (
            <>
              <div>
                <h3 className={styles.sectionTitle}>Website Customization</h3>
                <p className={styles.sectionDesc}>
                  Per-site CSS rules, reading width, and presets ({state.websiteRules.length}{' '}
                  configured).
                </p>
              </div>
              <div className={styles.noticeBox}>
                Website customization requests optional <code>scripting</code> and per-domain host
                permissions strictly for sites you enable. Arbitrary JavaScript,{' '}
                <code>@import</code>, and <code>url()</code> references are disallowed.
              </div>
              {onOpenWebsiteRules && (
                <div>
                  <Button
                    variant="primary"
                    onClick={() => {
                      onClose();
                      onOpenWebsiteRules();
                    }}
                  >
                    Open Website Rules Engine
                  </Button>
                </div>
              )}
            </>
          )}

          {activeCategory === 'shortcuts' && (
            <>
              <div>
                <h3 className={styles.sectionTitle}>Keyboard Shortcuts</h3>
                <p className={styles.sectionDesc}>Fast keyboard navigation across BraveOS.</p>
              </div>
              <div className={styles.noticeBox}>
                <strong>Optional address bar keyword:</strong> Type <code>bos</code> followed by a
                space in Brave&apos;s address bar to run BraveOS search prefixes (e.g.{' '}
                <code>bos yt music</code>) or open <code>home</code> / <code>palette</code>. This
                is a Chromium omnibox enhancement and does not replace Brave&apos;s native address
                bar.
              </div>
              <div className={styles.card}>
                <table className={styles.table}>
                  <thead>
                    <tr>
                      <th>Action</th>
                      <th>Shortcut</th>
                      <th>Scope</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td>Open Command Palette</td>
                      <td>
                        <kbd className={styles.kbd}>Ctrl+K</kbd>
                      </td>
                      <td>Inside BraveOS Home</td>
                    </tr>
                    <tr>
                      <td>Focus central search bar</td>
                      <td>
                        <kbd className={styles.kbd}>/</kbd>
                      </td>
                      <td>Inside BraveOS Home</td>
                    </tr>
                    <tr>
                      <td>Open Standalone Command Palette</td>
                      <td>
                        <kbd className={styles.kbd}>Alt+Shift+P</kbd>
                      </td>
                      <td>Global (remappable at brave://extensions/shortcuts)</td>
                    </tr>
                    <tr>
                      <td>Close active modal / palette</td>
                      <td>
                        <kbd className={styles.kbd}>Esc</kbd>
                      </td>
                      <td>Anywhere in BraveOS</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </>
          )}

          {activeCategory === 'notifications' && (
            <>
              <div>
                <h3 className={styles.sectionTitle}>Notifications</h3>
                <p className={styles.sectionDesc}>Local focus reminders and status alerts.</p>
              </div>
              <div className={styles.card}>
                <div className={styles.settingRow}>
                  <div className={styles.settingMeta}>
                    <div className={styles.settingLabel}>Focus session reminders</div>
                    <div className={styles.settingHint}>
                      Show unobtrusive local reminders when focus intervals complete (uses optional
                      Background Alarms when granted).
                    </div>
                  </div>
                  <Toggle
                    checked={settings.focusRemindersEnabled}
                    onChange={(val) => void updateSettings({ focusRemindersEnabled: val })}
                    label="Focus reminders"
                  />
                </div>
              </div>
            </>
          )}

          {activeCategory === 'privacy' && (
            <>
              <div>
                <h3 className={styles.sectionTitle}>Privacy & Data</h3>
                <p className={styles.sectionDesc}>
                  Local-first storage, zero telemetry, and permission transparency.
                </p>
              </div>
              <div className={styles.noticeBox}>
                BraveOS operates 100% locally using <code>chrome.storage.local</code>. There is no
                account, no cloud backend, and no analytics in v1.0. Because data stays on this
                machine, BraveOS settings do not automatically sync across devices—use Import /
                Export for backups.
              </div>

              <div className={styles.card}>
                {OPTIONAL_CAPABILITIES.map((cap) => {
                  const status = capabilities[cap.capability] ?? 'denied';
                  return (
                    <div key={cap.capability} className={styles.settingRow}>
                      <div className={styles.settingMeta}>
                        <div className={styles.settingLabel}>
                          {cap.label}{' '}
                          <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}>
                            ({cap.category})
                          </span>
                        </div>
                        <div className={styles.settingHint}>{cap.description}</div>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <Badge tone={status === 'granted' ? 'accent' : 'default'}>
                          {status === 'granted'
                            ? 'Granted'
                            : status === 'unavailable'
                              ? 'Browser only'
                              : 'Not granted'}
                        </Badge>
                        {status !== 'unavailable' && (
                          <Button
                            size="sm"
                            variant={status === 'granted' ? 'ghost' : 'secondary'}
                            onClick={() => {
                              void (async () => {
                                const next =
                                  status === 'granted'
                                    ? await permissionService.revokeCapability(cap.capability)
                                    : await permissionService.requestCapability(cap.capability);
                                setCapabilities((prev) => ({
                                  ...prev,
                                  [cap.capability]: next,
                                }));
                                await onPermissionsChanged?.();
                              })();
                            }}
                          >
                            {status === 'granted' ? 'Revoke' : 'Grant'}
                          </Button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className={styles.dangerBox}>
                <div>
                  <strong style={{ fontSize: '13px', color: 'var(--text-pure)' }}>
                    Delete all local BraveOS data
                  </strong>
                  <p style={{ marginTop: '4px', fontSize: '12px', color: 'var(--text-secondary)' }}>
                    Clears all custom profiles, shortcuts, tasks, notes, and search history from
                    local storage.
                  </p>
                </div>
                {!confirmReset ? (
                  <div>
                    <Button variant="danger" size="sm" onClick={() => setConfirmReset(true)}>
                      Delete all local data...
                    </Button>
                  </div>
                ) : (
                  <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                    <Button
                      variant="danger"
                      size="sm"
                      onClick={() => {
                        void resetAllData();
                        setConfirmReset(false);
                      }}
                    >
                      Confirm permanent reset
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => setConfirmReset(false)}>
                      Cancel
                    </Button>
                  </div>
                )}
              </div>
            </>
          )}

          {activeCategory === 'backup' && (
            <>
              <div>
                <h3 className={styles.sectionTitle}>Import / Export</h3>
                <p className={styles.sectionDesc}>
                  Create selective JSON backups validated with Zod on restore.
                </p>
              </div>
              <div className={styles.noticeBox}>
                Note: Saved session exports contain browsing URLs and page titles. Always review
                which sections you include before sharing a backup file.
              </div>
              <div className={styles.card}>
                <div className={styles.settingRow}>
                  <div className={styles.settingMeta}>
                    <div className={styles.settingLabel}>Include appearance & general settings</div>
                  </div>
                  <Toggle
                    checked={includeSettings}
                    onChange={setIncludeSettings}
                    label="Include settings"
                  />
                </div>
                <div className={styles.settingRow}>
                  <div className={styles.settingMeta}>
                    <div className={styles.settingLabel}>Include workspace profiles, layouts & shortcuts</div>
                  </div>
                  <Toggle
                    checked={includeProfiles}
                    onChange={setIncludeProfiles}
                    label="Include profiles"
                  />
                </div>
                <div className={styles.settingRow}>
                  <div className={styles.settingMeta}>
                    <div className={styles.settingLabel}>Include tasks & quick notes</div>
                    {!includeProfiles && (
                      <div className={styles.settingHint}>
                        Requires workspace profiles to be included.
                      </div>
                    )}
                  </div>
                  <Toggle
                    checked={includeProfiles && includeTasksAndNotes}
                    disabled={!includeProfiles}
                    onChange={setIncludeTasksAndNotes}
                    label="Include tasks and notes"
                  />
                </div>
                <div className={styles.settingRow}>
                  <div className={styles.settingMeta}>
                    <div className={styles.settingLabel}>
                      Include saved sessions ({state.savedSessions.length})
                    </div>
                    <div className={styles.settingHint}>
                      Contains saved page titles and browsing URLs.
                    </div>
                  </div>
                  <Toggle
                    checked={includeSessions}
                    onChange={setIncludeSessions}
                    label="Include saved sessions"
                  />
                </div>
                <div className={styles.settingRow}>
                  <div className={styles.settingMeta}>
                    <div className={styles.settingLabel}>
                      Include website CSS rules ({state.websiteRules.length})
                    </div>
                  </div>
                  <Toggle
                    checked={includeWebsiteRules}
                    onChange={setIncludeWebsiteRules}
                    label="Include website rules"
                  />
                </div>
              </div>

              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <Button variant="primary" size="md" onClick={handleDownloadBackup}>
                  <Download size={14} />
                  Download JSON Backup
                </Button>
                <label
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    height: '34px',
                    padding: '0 14px',
                    borderRadius: 'var(--radius-sm)',
                    border: '1px solid var(--border-subtle)',
                    backgroundColor: 'var(--bg-surface)',
                    fontSize: '13px',
                    cursor: 'pointer',
                  }}
                >
                  Load .json file
                  <input
                    type="file"
                    accept="application/json,.json"
                    onChange={handleFileUpload}
                    style={{ display: 'none' }}
                  />
                </label>
              </div>

              <textarea
                className={styles.textarea}
                value={importText}
                onChange={(e) => setImportText(e.target.value)}
                placeholder="Or paste a BraveOS JSON backup here to validate and restore..."
                aria-label="JSON backup payload"
              />

              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <Button variant="secondary" onClick={() => void handleImport()}>
                  Validate & Restore Backup
                </Button>
                {backupFeedback && (
                  <span
                    style={{
                      fontSize: '12.5px',
                      color:
                        backupFeedback.kind === 'err'
                          ? 'var(--status-danger)'
                          : 'var(--text-secondary)',
                    }}
                  >
                    {backupFeedback.text}
                  </span>
                )}
              </div>
            </>
          )}

          {activeCategory === 'about' && (
            <>
              <div>
                <h3 className={styles.sectionTitle}>About BraveOS</h3>
                <p className={styles.sectionDesc}>
                  Version {browserRuntime.getVersion()} · Manifest V3
                </p>
              </div>
              <div className={styles.noticeBox}>
                <strong>BraveOS — Your browser. Reimagined.</strong>
                <p style={{ marginTop: '8px' }}>
                  BraveOS is an independent third-party browser extension and is not affiliated with
                  or endorsed by Brave Software, Inc.
                </p>
                <p style={{ marginTop: '8px' }}>
                  <strong>Browser boundaries:</strong> As a standard Chromium extension, BraveOS
                  enhances your New Tab, productivity workflows, and command palette without
                  replacing Brave&apos;s native address bar, native tab strip, internal{' '}
                  <code>brave://</code> pages, or built-in Shields protections.
                </p>
              </div>
            </>
          )}
        </div>
      </div>
    </Modal>
  );
}
