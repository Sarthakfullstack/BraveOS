import { useBraveOSStore, selectActiveProfile } from '@/src/app/store';
import type { OptionalCapability, PermissionStatus, SavedSession } from '@/src/types/state';
import { BookmarksWidget } from './widgets/BookmarksWidget';
import { ClockWidget } from './widgets/ClockWidget';
import { FocusWidget } from './widgets/FocusWidget';
import { GreetingWidget } from './widgets/GreetingWidget';
import { NotesWidget } from './widgets/NotesWidget';
import { RecentActivityWidget } from './widgets/RecentActivityWidget';
import { SessionsWidget } from './widgets/SessionsWidget';
import { ShortcutsWidget } from './widgets/ShortcutsWidget';
import { TasksWidget } from './widgets/TasksWidget';
import styles from './WidgetWorkspace.module.css';

interface WidgetWorkspaceProps {
  now: Date;
  capabilityStatuses: Partial<Record<OptionalCapability, PermissionStatus>>;
  onRequestCapability: (capability: OptionalCapability) => Promise<void>;
  onOpenSettings: (category?: string) => void;
  onOpenProfileManager: () => void;
  onOpenCustomizer: () => void;
  onOpenSmartTabs: (view?: 'overview' | 'duplicates' | 'sessions') => void;
  onRestoreSession: (session: SavedSession) => void;
}

export function WidgetWorkspace({
  now,
  capabilityStatuses,
  onRequestCapability,
  onOpenSettings,
  onOpenProfileManager,
  onOpenCustomizer,
  onOpenSmartTabs,
  onRestoreSession,
}: WidgetWorkspaceProps) {
  const {
    state,
    setWidgetSize,
    addShortcut,
    updateShortcut,
    removeShortcut,
    moveShortcut,
    addTask,
    toggleTask,
    editTask,
    deleteTask,
    moveTask,
    clearCompletedTasks,
    setNotes,
    startFocus,
    pauseFocus,
    resetFocus,
    completeCurrentFocusBlock,
    startNextSuggestedFocusPhase,
    toggleFocusMode,
    clearSearchHistory,
  } = useBraveOSStore();

  const profile = selectActiveProfile(state);
  const { settings } = state;

  const enabledWidgets = [...profile.widgets]
    .filter((w) => w.enabled)
    .sort((a, b) => a.order - b.order);

  // Exclude clock/greeting from grid ONLY if the user wants hero-only? No! Let's let the widget grid render
  // all enabled workspace widgets cleanly, keeping clock & greeting compactly available or toggleable.
  // Actually, in defaults.ts let's check: clock & greeting are enabled:true by default; having them appear BOTH
  // in hero AND as cards in the grid would look redundant! Let's refine defaults or let hero respect them,
  // OR keep workspace widgets in the grid (`shortcuts`, `tasks`, `notes`, `focus`, `bookmarks`, `sessions`, `recent`)
  // while `clock` & `greeting` control hero/compact cards! Let's check: if `clock` & `greeting` are rendered in the hero
  // when enabled, and if someone wants a compact clock card in the grid? No, toggling `clock` & `greeting` in the customizer
  // controlling whether Clock & Greeting appear in the Hero (or compact card if disabled in hero) is super clean!
  // Let's render `shortcuts`, `tasks`, `notes`, `focus`, `bookmarks`, `sessions`, `recent` in the grid,
  // AND show an optional empty state if all grid widgets are disabled.

  const gridWidgets = enabledWidgets.filter(
    (w) => w.id !== 'clock' && w.id !== 'greeting',
  );

  if (gridWidgets.length === 0) {
    return (
      <section className={styles.emptySection} aria-label="Dashboard widgets">
        <p className={styles.emptyTitle}>Clean canvas active</p>
        <p className={styles.emptyDesc}>
          All workspace widgets are hidden for {profile.name}.
        </p>
        <button type="button" className={styles.customizeLink} onClick={onOpenCustomizer}>
          Configure widgets
        </button>
      </section>
    );
  }

  return (
    <section
      className={`${styles.grid} ${settings.compactDensity ? styles.compact : ''}`.trim()}
      aria-label="Dashboard widgets"
    >
      {gridWidgets.map((widget) => {
        const toggleSize = () =>
          void setWidgetSize(widget.id, widget.size === 'wide' ? 'compact' : 'wide');

        switch (widget.id) {
          case 'shortcuts':
            return (
              <ShortcutsWidget
                key={widget.id}
                shortcuts={profile.shortcuts}
                size={widget.size}
                openInNewTab={settings.openLinksInNewTab}
                onToggleSize={toggleSize}
                onAdd={addShortcut}
                onUpdate={updateShortcut}
                onRemove={removeShortcut}
                onMove={moveShortcut}
              />
            );

          case 'tasks':
            return (
              <TasksWidget
                key={widget.id}
                tasks={profile.tasks}
                size={widget.size}
                onToggleSize={toggleSize}
                onAdd={addTask}
                onToggle={toggleTask}
                onEdit={editTask}
                onDelete={deleteTask}
                onMove={moveTask}
                onClearCompleted={clearCompletedTasks}
              />
            );

          case 'notes':
            return (
              <NotesWidget
                key={widget.id}
                notes={profile.notes}
                size={widget.size}
                onToggleSize={toggleSize}
                onSaveNotes={setNotes}
              />
            );

          case 'focus':
            return (
              <FocusWidget
                key={widget.id}
                now={now}
                focusTimer={state.focusTimer}
                stats={state.productivityStats}
                profile={profile}
                alarmsPermission={capabilityStatuses.alarms ?? 'denied'}
                size={widget.size}
                onStart={startFocus}
                onPause={pauseFocus}
                onReset={resetFocus}
                onCompleteBlock={completeCurrentFocusBlock}
                onStartNextPhase={startNextSuggestedFocusPhase}
                onToggleFocusMode={toggleFocusMode}
                onRequestAlarmsPermission={() => onRequestCapability('alarms')}
                onOpenProductivitySettings={() => onOpenSettings('productivity')}
              />
            );

          case 'bookmarks':
            return (
              <BookmarksWidget
                key={widget.id}
                size={widget.size}
                openInNewTab={settings.openLinksInNewTab}
                permissionStatus={capabilityStatuses.bookmarks ?? 'denied'}
                onRequestPermission={() => onRequestCapability('bookmarks')}
                onToggleSize={toggleSize}
              />
            );

          case 'sessions':
            return (
              <SessionsWidget
                key={widget.id}
                savedSessions={state.savedSessions}
                tabsPermission={capabilityStatuses.tabs ?? 'denied'}
                size={widget.size}
                onToggleSize={toggleSize}
                onOpenSessionsManager={() => onOpenSmartTabs('sessions')}
                onRestoreSession={onRestoreSession}
              />
            );

          case 'recent':
            return (
              <RecentActivityWidget
                key={widget.id}
                recentSearches={state.recentSearches}
                size={widget.size}
                openInNewTab={settings.openLinksInNewTab}
                permissionStatus={capabilityStatuses.history ?? 'denied'}
                onRequestPermission={() => onRequestCapability('history')}
                onToggleSize={toggleSize}
                onClearSearches={clearSearchHistory}
              />
            );

          case 'clock':
            return (
              <ClockWidget
                key={widget.id}
                now={now}
                use24Hour={settings.use24HourClock}
                showSeconds={settings.showSeconds}
                size={widget.size}
              />
            );

          case 'greeting':
            return (
              <GreetingWidget
                key={widget.id}
                now={now}
                userName={settings.userName}
                profile={profile}
                size={widget.size}
                onOpenProfiles={onOpenProfileManager}
              />
            );

          default:
            return null;
        }
      })}
    </section>
  );
}
