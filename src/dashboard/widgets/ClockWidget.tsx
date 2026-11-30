import { formatClockTime, formatReadableDate } from '@/src/shared/time';
import type { WidgetSize } from '@/src/types/state';
import { WidgetCard } from './WidgetCard';
import styles from './widgets.module.css';

interface ClockWidgetProps {
  now: Date;
  use24Hour: boolean;
  showSeconds: boolean;
  size: WidgetSize;
}

export function ClockWidget({ now, use24Hour, showSeconds, size }: ClockWidgetProps) {
  const time = formatClockTime(now, { use24Hour, showSeconds });
  const dateText = formatReadableDate(now);
  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;

  return (
    <WidgetCard title="Clock & Date" size={size}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: 'auto', marginBottom: 'auto' }}>
        <div className={styles.bigNumber}>
          {time.main}
          {time.seconds && (
            <span style={{ fontSize: '18px', color: 'var(--text-muted)', marginLeft: '4px' }}>
              :{time.seconds}
            </span>
          )}
          {time.meridiem && (
            <span style={{ fontSize: '13px', color: 'var(--text-secondary)', marginLeft: '6px' }}>
              {time.meridiem}
            </span>
          )}
        </div>
        <div style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>{dateText}</div>
        <div className={styles.mutedText} style={{ fontFamily: 'var(--font-mono)' }}>
          {timezone}
        </div>
      </div>
    </WidgetCard>
  );
}
