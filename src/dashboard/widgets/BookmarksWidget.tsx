import { useEffect, useState } from 'react';
import { Bookmark, ExternalLink } from 'lucide-react';
import { bookmarksAdapter, type BrowserBookmarkItem } from '@/src/browser/bookmarks';
import { Button } from '@/src/components/Button';
import { getHostnameLabel } from '@/src/shared/url';
import type { PermissionStatus, WidgetSize } from '@/src/types/state';
import { WidgetCard } from './WidgetCard';
import styles from './widgets.module.css';

interface BookmarksWidgetProps {
  size: WidgetSize;
  openInNewTab: boolean;
  permissionStatus: PermissionStatus;
  onRequestPermission: () => Promise<void>;
  onToggleSize: () => void;
}

export function BookmarksWidget({
  size,
  openInNewTab,
  permissionStatus,
  onRequestPermission,
  onToggleSize,
}: BookmarksWidgetProps) {
  const [liveBookmarks, setLiveBookmarks] = useState<BrowserBookmarkItem[]>([]);
  const [loading, setLoading] = useState(false);
  const isLive = permissionStatus === 'granted';

  useEffect(() => {
    if (!isLive) {
      setLiveBookmarks([]);
      return;
    }
    let cancelled = false;
    setLoading(true);
    void bookmarksAdapter
      .getRecent(6)
      .then((items) => {
        if (!cancelled) setLiveBookmarks(items);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [isLive]);

  return (
    <WidgetCard
      title="Quick Bookmarks"
      size={size}
      supportsWide
      onToggleSize={onToggleSize}
    >
      {!isLive ? (
        <div className={styles.empty}>
          <Bookmark size={18} />
          <span>Connect your browser bookmarks locally for one-click access.</span>
          {permissionStatus !== 'unavailable' ? (
            <Button size="sm" variant="secondary" onClick={() => void onRequestPermission()}>
              Connect Bookmarks
            </Button>
          ) : (
            <span className={styles.mutedText}>Available when running inside Brave.</span>
          )}
        </div>
      ) : loading ? (
        <div className={styles.empty}>Loading bookmarks...</div>
      ) : liveBookmarks.length === 0 ? (
        <div className={styles.empty}>No browser bookmarks found yet.</div>
      ) : (
        <ul className={styles.list}>
          {liveBookmarks.map((item) => (
            <li key={item.id}>
              <a
                href={item.url}
                target={openInNewTab ? '_blank' : undefined}
                rel={openInNewTab ? 'noopener noreferrer' : undefined}
                className={styles.row}
              >
                <span className={styles.rowMain}>
                  <span className={styles.rowTitle}>{item.title}</span>
                  <span className={styles.rowSub}>{getHostnameLabel(item.url)}</span>
                </span>
                <ExternalLink size={12} color="var(--text-muted)" />
              </a>
            </li>
          ))}
        </ul>
      )}
    </WidgetCard>
  );
}
