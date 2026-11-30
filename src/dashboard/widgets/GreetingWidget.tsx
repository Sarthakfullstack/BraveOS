import { SEARCH_PROVIDERS } from '@/src/search/providers';
import { getTimeGreeting } from '@/src/shared/time';
import type { WidgetSize, WorkspaceProfile } from '@/src/types/state';
import { WidgetCard } from './WidgetCard';
import styles from './widgets.module.css';

interface GreetingWidgetProps {
  now: Date;
  userName: string;
  profile: WorkspaceProfile;
  size: WidgetSize;
  onOpenProfiles: () => void;
}

export function GreetingWidget({
  now,
  userName,
  profile,
  size,
  onOpenProfiles,
}: GreetingWidgetProps) {
  const pendingTasks = profile.tasks.filter((t) => !t.completed).length;
  const provider = SEARCH_PROVIDERS[profile.defaultSearchProvider];

  return (
    <WidgetCard
      title="Workspace Brief"
      size={size}
      headerAction={
        <button type="button" className={styles.pillBtn} onClick={onOpenProfiles}>
          Switch
        </button>
      }
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginTop: 'auto', marginBottom: 'auto' }}>
        <div style={{ fontSize: '17px', fontWeight: 600, color: 'var(--text-pure)', letterSpacing: '-0.01em' }}>
          {getTimeGreeting(now, userName)}
        </div>
        <p style={{ fontSize: '12.5px', color: 'var(--text-secondary)' }}>
          Active workspace: <strong style={{ color: 'var(--text-primary)' }}>{profile.name}</strong>
        </p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', fontSize: '12px', color: 'var(--text-muted)' }}>
          <span>{pendingTasks} pending {pendingTasks === 1 ? 'task' : 'tasks'}</span>
          <span>•</span>
          <span>{profile.shortcuts.length} shortcuts</span>
          <span>•</span>
          <span>Default: {provider.shortName}</span>
        </div>
      </div>
    </WidgetCard>
  );
}
