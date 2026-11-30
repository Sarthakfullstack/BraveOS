import type { ReactNode } from 'react';
import { Maximize2, Minimize2 } from 'lucide-react';
import type { WidgetSize } from '@/src/types/state';
import styles from './WidgetCard.module.css';

interface WidgetCardProps {
  title: string;
  size: WidgetSize;
  supportsWide?: boolean;
  headerAction?: ReactNode;
  onToggleSize?: () => void;
  children: ReactNode;
}

export function WidgetCard({
  title,
  size,
  supportsWide = false,
  headerAction,
  onToggleSize,
  children,
}: WidgetCardProps) {
  return (
    <section
      className={`${styles.card} ${size === 'wide' ? styles.wide : styles.compact}`}
      aria-label={title}
    >
      <header className={styles.header}>
        <div className={styles.titleGroup}>
          <h3 className={styles.title}>{title}</h3>
        </div>
        <div className={styles.actions}>
          {headerAction}
          {supportsWide && onToggleSize && (
            <button
              type="button"
              className={styles.iconBtn}
              onClick={onToggleSize}
              title={size === 'wide' ? 'Switch to compact width' : 'Expand widget width'}
              aria-label={size === 'wide' ? `Compact ${title}` : `Expand ${title}`}
            >
              {size === 'wide' ? <Minimize2 size={13} /> : <Maximize2 size={13} />}
            </button>
          )}
        </div>
      </header>
      <div className={styles.content}>{children}</div>
    </section>
  );
}
