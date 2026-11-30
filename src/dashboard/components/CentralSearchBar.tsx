import { useMemo, useState, type RefObject } from 'react';
import { ArrowRight, ChevronDown, Search, X } from 'lucide-react';
import { browserRuntime } from '@/src/browser/runtime';
import { SEARCH_PROVIDERS, SEARCH_PROVIDER_LIST } from '@/src/search/providers';
import { detectPrefixProvider, resolveSearchQuery } from '@/src/search/router';
import type { RecentSearchEntry, SearchProviderId } from '@/src/types/state';
import styles from './CentralSearchBar.module.css';

interface CentralSearchBarProps {
  inputRef: RefObject<HTMLInputElement | null>;
  defaultProviderId: SearchProviderId;
  openInNewTab: boolean;
  enableSearchHistory: boolean;
  recentSearches: RecentSearchEntry[];
  query: string;
  onQueryChange: (value: string) => void;
  onChangeDefaultProvider: (providerId: SearchProviderId) => Promise<void>;
  onRecordSearch: (query: string, providerId: SearchProviderId) => Promise<void>;
  onClearHistory: () => Promise<void>;
}

export function CentralSearchBar({
  inputRef,
  defaultProviderId,
  openInNewTab,
  enableSearchHistory,
  recentSearches,
  query,
  onQueryChange,
  onChangeDefaultProvider,
  onRecordSearch,
  onClearHistory,
}: CentralSearchBarProps) {
  const [providerMenuOpen, setProviderMenuOpen] = useState(false);
  const [focused, setFocused] = useState(false);

  const prefixDetection = useMemo(() => detectPrefixProvider(query), [query]);
  const activeProvider = prefixDetection.provider ?? SEARCH_PROVIDERS[defaultProviderId];

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const resolved = resolveSearchQuery(query, defaultProviderId);
    if (!resolved) return;
    if (resolved.cleanQuery) {
      await onRecordSearch(resolved.cleanQuery, resolved.provider.id);
    }
    await browserRuntime.navigateCurrentTab(resolved.targetUrl, openInNewTab);
  };

  const showHistoryDropdown =
    focused && enableSearchHistory && recentSearches.length > 0 && !query.trim();

  return (
    <div className={styles.wrapper}>
      <form
        className={`${styles.form} ${focused ? styles.focused : ''}`.trim()}
        onSubmit={(e) => void handleSubmit(e)}
        role="search"
        aria-label="BraveOS unified search"
      >
        <div className={styles.providerAnchor}>
          <button
            type="button"
            className={styles.providerBtn}
            onClick={() => setProviderMenuOpen((prev) => !prev)}
            aria-haspopup="listbox"
            aria-expanded={providerMenuOpen}
            title="Select default search engine for this workspace"
          >
            <span className={styles.providerTag}>{activeProvider.shortName}</span>
            <ChevronDown size={13} color="var(--text-muted)" />
          </button>

          {providerMenuOpen && (
            <div className={styles.providerMenu} role="listbox" aria-label="Search providers">
              {SEARCH_PROVIDER_LIST.map((provider) => (
                <button
                  key={provider.id}
                  type="button"
                  role="option"
                  aria-selected={provider.id === defaultProviderId}
                  className={`${styles.providerOption} ${
                    provider.id === defaultProviderId ? styles.providerOptionActive : ''
                  }`.trim()}
                  onClick={() => {
                    void onChangeDefaultProvider(provider.id);
                    setProviderMenuOpen(false);
                    inputRef.current?.focus();
                  }}
                >
                  <span>{provider.name}</span>
                  <kbd className={styles.prefixCode}>{provider.prefixes[0]}</kbd>
                </button>
              ))}
            </div>
          )}
        </div>

        <Search size={16} className={styles.searchIcon} aria-hidden="true" />

        <input
          ref={inputRef}
          type="text"
          className={styles.input}
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => {
            window.setTimeout(() => setFocused(false), 160);
          }}
          placeholder={`Search ${activeProvider.name} — or prefix with yt, gh, wiki, ddg...`}
          aria-label="Search query"
        />

        {prefixDetection.prefix && (
          <span className={styles.routedPill} title={`Routing via prefix "${prefixDetection.prefix}"`}>
            → {prefixDetection.provider?.name}
          </span>
        )}

        {query && (
          <button
            type="button"
            className={styles.clearBtn}
            onClick={() => {
              onQueryChange('');
              inputRef.current?.focus();
            }}
            aria-label="Clear search query"
          >
            <X size={14} />
          </button>
        )}

        <button type="submit" className={styles.submitBtn} aria-label="Submit search">
          <ArrowRight size={15} />
        </button>
      </form>

      {showHistoryDropdown && (
        <div className={styles.historyDropdown} aria-label="Recent searches">
          <div className={styles.historyHeader}>
            <span>Recent local searches</span>
            <button
              type="button"
              className={styles.clearHistoryBtn}
              onMouseDown={(e) => {
                e.preventDefault();
                void onClearHistory();
              }}
            >
              Clear
            </button>
          </div>
          {recentSearches.slice(0, 5).map((entry) => {
            const prov = SEARCH_PROVIDERS[entry.providerId];
            return (
              <button
                key={entry.id}
                type="button"
                className={styles.historyItem}
                onMouseDown={(e) => {
                  e.preventDefault();
                  void browserRuntime.navigateCurrentTab(
                    prov.buildSearchUrl(entry.query),
                    openInNewTab,
                  );
                }}
              >
                <span className={styles.historyQuery}>{entry.query}</span>
                <span className={styles.historyProvider}>{prov.shortName}</span>
              </button>
            );
          })}
        </div>
      )}

      <div className={styles.hintRow}>
        <span>Prefixes:</span>
        <code>yt</code>
        <code>gh</code>
        <code>wiki</code>
        <code>ddg</code>
        <code>brave</code>
        <code>g</code>
        <span className={styles.hintSeparator}>·</span>
        <span>Press <kbd className={styles.inlineKbd}>/</kbd> to focus</span>
      </div>
    </div>
  );
}
