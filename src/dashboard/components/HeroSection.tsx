import type { RefObject } from 'react';
import { formatClockTime, formatReadableDate, getTimeGreeting } from '@/src/shared/time';
import type { RecentSearchEntry, SearchProviderId, SettingsState, WorkspaceProfile } from '@/src/types/state';
import { CentralSearchBar } from './CentralSearchBar';
import styles from './HeroSection.module.css';

interface HeroSectionProps {
  now: Date;
  settings: SettingsState;
  profile: WorkspaceProfile;
  recentSearches: RecentSearchEntry[];
  searchInputRef: RefObject<HTMLInputElement | null>;
  searchQuery: string;
  onSearchQueryChange: (val: string) => void;
  onChangeDefaultProvider: (providerId: SearchProviderId) => Promise<void>;
  onRecordSearch: (query: string, providerId: SearchProviderId) => Promise<void>;
  onClearHistory: () => Promise<void>;
}

export function HeroSection({
  now,
  settings,
  profile,
  recentSearches,
  searchInputRef,
  searchQuery,
  onSearchQueryChange,
  onChangeDefaultProvider,
  onRecordSearch,
  onClearHistory,
}: HeroSectionProps) {
  const clockWidgetEnabled = profile.widgets.find((w) => w.id === 'clock')?.enabled ?? true;
  const greetingWidgetEnabled = profile.widgets.find((w) => w.id === 'greeting')?.enabled ?? true;

  const time = formatClockTime(now, {
    use24Hour: settings.use24HourClock,
    showSeconds: settings.showSeconds,
  });
  const dateLabel = formatReadableDate(now);
  const greeting = getTimeGreeting(now, settings.userName);

  return (
    <section className={styles.hero} aria-label="BraveOS Home">
      {(settings.showGreeting && greetingWidgetEnabled) && (
        <p className={styles.greeting}>{greeting}</p>
      )}

      {clockWidgetEnabled && (
        <div className={styles.clockBlock}>
          <h1 className={styles.clock}>
            {time.main}
            {time.seconds && <span className={styles.seconds}>:{time.seconds}</span>}
            {time.meridiem && <span className={styles.meridiem}>{time.meridiem}</span>}
          </h1>
          <p className={styles.date}>{dateLabel}</p>
        </div>
      )}

      <div className={styles.searchSlot}>
        <CentralSearchBar
          inputRef={searchInputRef}
          defaultProviderId={profile.defaultSearchProvider}
          openInNewTab={settings.openLinksInNewTab}
          enableSearchHistory={settings.enableSearchHistory}
          recentSearches={recentSearches}
          query={searchQuery}
          onQueryChange={onSearchQueryChange}
          onChangeDefaultProvider={onChangeDefaultProvider}
          onRecordSearch={onRecordSearch}
          onClearHistory={onClearHistory}
        />
      </div>
    </section>
  );
}
