import { ExternalLink, Layers } from 'lucide-react';
import { Button } from '@/src/components/Button';
import { getHostnameLabel } from '@/src/shared/url';
import type { PermissionStatus, SavedSession, WidgetSize } from '@/src/types/state';
import { WidgetCard } from './WidgetCard';
import styles from './widgets.module.css';

interface SessionsWidgetProps {
  savedSessions: SavedSession[];
  tabsPermission: PermissionStatus;
  size: WidgetSize;
  onToggleSize: () => void;
  onOpenSessionsManager: () => void;
  onRestoreSession: (session: SavedSession) => void;
}

export function SessionsWidget({
  savedSessions,
  tabsPermission,
  size,
  onToggleSize,
  onOpenSessionsManager,
  onRestoreSession,
}: SessionsWidgetProps) {
  return (
    <WidgetCard
      title="Saved Sessions"
      size={size}
      supportsWide
      onToggleSize={onToggleSize}
      headerAction={
        <button type="button" className={styles.pillBtn} onClick={onOpenSessionsManager}>
          Manage
        </button>
      }
    >
      {savedSessions.length === 0 ? (
        <div className={styles.empty}>
          <Layers size={18} />
          <span>
            {tabsPermission === 'granted'
              ? 'Save your current window tabs into named local sessions.'
              : 'Connect Open Tabs to capture and restore window sessions locally.'}
          </span>
          <Button size="sm" variant="secondary" onClick={onOpenSessionsManager}>
            {tabsPermission === 'granted' ? 'Save Current Window' : 'Open Session Manager'}
          </Button>
        </div>
      ) : (
        <ul className={styles.list}>
          {savedSessions.slice(0, 4).map((session) => {
            const domains = Array.from(
              new Set(session.tabs.map((t) => getHostnameLabel(t.url))),
            ).slice(0, 3);
            return (
              <li key={session.id} className={styles.row}>
                <Layers size={14} color="var(--text-muted)" />
                <div className={styles.rowMain}>
                  <span className={styles.rowTitle}>{session.name}</span>
                  <span className={styles.rowSub}>
                    {session.tabs.length} tabs · {domains.join(', ')}
                  </span>
                </div>
                <button
                  type="button"
                  className={styles.miniBtn}
                  onClick={() => onRestoreSession(session)}
                  title={`Restore ${session.name}`}
                  aria-label={`Restore ${session.name}`}
                >
                  <ExternalLink size={12} />
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </WidgetCard>
  );
}
