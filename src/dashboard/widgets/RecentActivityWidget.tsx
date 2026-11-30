import { useEffect, useState } from 'react';
import { History, Search } from 'lucide-react';
import { historyAdapter, type BrowserHistoryItem } from '@/src/browser/history';
import { Button } from '@/src/components/Button';
import { SEARCH_PROVIDERS } from '@/src/search/providers';
import { getHostnameLabel } from '@/src/shared/url';
import type { PermissionStatus, RecentSearchEntry, WidgetSize } from '@/src/types/state';
import { WidgetCard } from './WidgetCard';
import styles from './widgets.module.css';

interface RecentActivityWidgetProps {
  recentSearches: RecentSearchEntry[];
  size: WidgetSize;
  openInNewTab: boolean;
  permissionStatus: PermissionStatus;
  onRequestPermission: () => Promise<void>;
  onToggleSize: () => void;
  onClearSearches: () => Promise<void>;
}

export function RecentActivityWidget({
  recentSearches,
  size,
  openInNewTab,
  permissionStatus,
  onRequestPermission,
  onToggleSize,
  onClearSearches,
}: RecentActivityWidgetProps) {
  const [liveHistory, setLiveHistory] = useState<BrowserHistoryItem[]>([]);
  const isLive = permissionStatus === 'granted';

  useEffect(() => {
    if (!isLive) {
      setLiveHistory([]);
      return;
    }
    let cancelled = false;
    void historyAdapter.getRecent(5).then((items) => {
      if (!cancelled) setLiveHistory(items);
    });
    return () => {
      cancelled = true;
    };
  }, [isLive]);

  const hasItems = recentSearches.length > 0 || (isLive && liveHistory.length > 0);

  return (
    <WidgetCard
      title="Recent Activity"
      size={size}
      supportsWide
      onToggleSize={onToggleSize}
      headerAction={
        <div style={{ display: 'flex', gap: '4px' }}>
          {recentSearches.length > 0 && (
            <button
              type="button"
              className={styles.pillBtn}
              onClick={() => void onClearSearches()}
            >
              Clear searches
            </button>
          )}
          {!isLive && permissionStatus !== 'unavailable' && (
            <button
              type="button"
              className={styles.pillBtn}
              onClick={() => void onRequestPermission()}
            >
              Connect history
            </button>
          )}
        </div>
      }
    >
      {!hasItems ? (
        <div className={styles.empty}>
          <History size={18} />
          <span>
            {isLive
              ? 'Your recent searches and visited pages will appear here.'
              : 'Recent local searches appear here. Connect browsing history optionally to include visited sites.'}
          </span>
          {!isLive && permissionStatus !== 'unavailable' && (
            <Button size="sm" variant="secondary" onClick={() => void onRequestPermission()}>
              Connect History
            </Button>
          )}
        </div>
      ) : (
        <ul className={styles.list}>
          {recentSearches.slice(0, 3).map((entry) => {
            const provider = SEARCH_PROVIDERS[entry.providerId];
            return (
              <li key={entry.id}>
                <a
                  href={provider.buildSearchUrl(entry.query)}
                  target={openInNewTab ? '_blank' : undefined}
                  rel={openInNewTab ? 'noopener noreferrer' : undefined}
                  className={styles.row}
                >
                  <Search size={13} color="var(--text-muted)" />
                  <span className={styles.rowMain}>
                    <span className={styles.rowTitle}>{entry.query}</span>
                    <span className={styles.rowSub}>Search · {provider.name}</span>
                  </span>
                </a>
              </li>
            );
          })}

          {isLive &&
            liveHistory.map((item) => (
              <li key={item.id}>
                <a
                  href={item.url}
                  target={openInNewTab ? '_blank' : undefined}
                  rel={openInNewTab ? 'noopener noreferrer' : undefined}
                  className={styles.row}
                >
                  <History size={13} color="var(--text-muted)" />
                  <span className={styles.rowMain}>
                    <span className={styles.rowTitle}>{item.title}</span>
                    <span className={styles.rowSub}>{getHostnameLabel(item.url)}</span>
                  </span>
                </a>
              </li>
            ))}
        </ul>
      )}
    </WidgetCard>
  );
}
