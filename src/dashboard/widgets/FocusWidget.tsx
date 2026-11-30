import { useEffect } from 'react';
import { Bell, Pause, Play, RotateCcw } from 'lucide-react';
import { Button } from '@/src/components/Button';
import { computeRemainingSeconds, getNextFocusPhase } from '@/src/productivity/timer';
import { formatDurationSeconds } from '@/src/shared/time';
import type {
  FocusPhase,
  FocusTimerState,
  PermissionStatus,
  ProductivityStats,
  WidgetSize,
  WorkspaceProfile,
} from '@/src/types/state';
import { WidgetCard } from './WidgetCard';
import styles from './widgets.module.css';

interface FocusWidgetProps {
  now: Date;
  focusTimer: FocusTimerState;
  stats: ProductivityStats;
  profile: WorkspaceProfile;
  alarmsPermission: PermissionStatus;
  size: WidgetSize;
  onStart: () => Promise<void>;
  onPause: () => Promise<void>;
  onReset: (phase?: FocusPhase) => Promise<void>;
  onCompleteBlock: () => Promise<void>;
  onStartNextPhase: () => Promise<void>;
  onToggleFocusMode: () => Promise<void>;
  onRequestAlarmsPermission: () => Promise<void>;
  onOpenProductivitySettings: () => void;
}

export function FocusWidget({
  now,
  focusTimer,
  stats,
  profile,
  alarmsPermission,
  size,
  onStart,
  onPause,
  onReset,
  onCompleteBlock,
  onStartNextPhase,
  onToggleFocusMode,
  onRequestAlarmsPermission,
  onOpenProductivitySettings,
}: FocusWidgetProps) {
  const remainingSeconds = computeRemainingSeconds(focusTimer, now.getTime());

  useEffect(() => {
    if (focusTimer.status === 'running' && remainingSeconds <= 0) {
      void onCompleteBlock();
    }
  }, [focusTimer.status, remainingSeconds, onCompleteBlock]);

  const nextPhase = getNextFocusPhase(
    focusTimer.phase,
    focusTimer.completedFocusSessions,
    profile.longBreakInterval,
  );
  const nextPhaseLabel =
    nextPhase === 'longBreak'
      ? `Start ${profile.longBreakMinutes}m Long Break`
      : nextPhase === 'shortBreak'
        ? `Start ${profile.shortBreakMinutes}m Short Break`
        : `Start ${profile.focusMinutes}m Focus`;

  return (
    <WidgetCard
      title="Focus Timer"
      size={size}
      headerAction={
        <div style={{ display: 'flex', gap: '4px' }}>
          <button
            type="button"
            className={`${styles.pillBtn} ${
              focusTimer.focusModeActive ? styles.pillBtnActive : ''
            }`.trim()}
            onClick={() => void onToggleFocusMode()}
            aria-pressed={focusTimer.focusModeActive}
            title="Toggle local distraction reminder banner"
          >
            Focus Mode
          </button>
          <button type="button" className={styles.pillBtn} onClick={onOpenProductivitySettings}>
            Durations
          </button>
        </div>
      }
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginTop: 'auto', marginBottom: 'auto' }}>
        <div className={styles.pillGroup} role="tablist" aria-label="Focus mode">
          <button
            type="button"
            role="tab"
            aria-selected={focusTimer.phase === 'focus'}
            className={`${styles.pillBtn} ${focusTimer.phase === 'focus' ? styles.pillBtnActive : ''}`}
            onClick={() => void onReset('focus')}
          >
            Focus
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={focusTimer.phase === 'shortBreak'}
            className={`${styles.pillBtn} ${
              focusTimer.phase === 'shortBreak' ? styles.pillBtnActive : ''
            }`}
            onClick={() => void onReset('shortBreak')}
          >
            Short
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={focusTimer.phase === 'longBreak'}
            className={`${styles.pillBtn} ${
              focusTimer.phase === 'longBreak' ? styles.pillBtnActive : ''
            }`}
            onClick={() => void onReset('longBreak')}
          >
            Long
          </button>
        </div>

        <div className={styles.bigNumber} aria-live="polite">
          {formatDurationSeconds(remainingSeconds)}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          {focusTimer.status === 'completed' ? (
            <Button variant="primary" size="sm" onClick={() => void onStartNextPhase()}>
              <Play size={13} />
              {nextPhaseLabel}
            </Button>
          ) : (
            <Button
              variant="primary"
              size="sm"
              onClick={() =>
                void (focusTimer.status === 'running' ? onPause() : onStart())
              }
            >
              {focusTimer.status === 'running' ? <Pause size={13} /> : <Play size={13} />}
              {focusTimer.status === 'running'
                ? 'Pause'
                : focusTimer.status === 'paused'
                  ? 'Resume'
                  : 'Start'}
            </Button>
          )}
          <Button
            variant="ghost"
            size="sm"
            onClick={() => void onReset(focusTimer.phase)}
            aria-label="Reset timer"
          >
            <RotateCcw size={13} />
            Reset
          </Button>
        </div>

        <div className={styles.metaFooter} style={{ marginTop: 0 }}>
          <span>
            Today: {stats.completedBlocksToday} {stats.completedBlocksToday === 1 ? 'block' : 'blocks'} ·{' '}
            {stats.focusMinutesTotal}m total
          </span>
          {alarmsPermission === 'granted' ? (
            <span title="Timer persists via timestamps and chrome.alarms across worker suspension">
              <Bell size={11} style={{ verticalAlign: 'middle', marginRight: '3px' }} />
              Alarm synced
            </span>
          ) : alarmsPermission !== 'unavailable' ? (
            <button
              type="button"
              className={styles.pillBtn}
              onClick={() => void onRequestAlarmsPermission()}
              title="Enable optional alarms permission so timer survives closed tabs"
            >
              Sync alarm
            </button>
          ) : (
            <span>Timestamp persisted</span>
          )}
        </div>
      </div>
    </WidgetCard>
  );
}
