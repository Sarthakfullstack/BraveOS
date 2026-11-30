import { describe, expect, it } from 'vitest';
import { SEARCH_PROVIDER_LIST } from '@/src/search/providers';
import { detectPrefixProvider, resolveSearchQuery } from '@/src/search/router';

describe('search router', () => {
  it('routes plain queries to the configured default provider with proper encoding', () => {
    const result = resolveSearchQuery('react & typescript', 'brave');
    expect(result).not.toBeNull();
    expect(result?.provider.id).toBe('brave');
    expect(result?.matchedPrefix).toBeNull();
    expect(result?.targetUrl).toBe(
      'https://search.brave.com/search?q=react%20%26%20typescript',
    );
  });

  it('routes correctly across all seven search providers using their prefixes', () => {
    const cases: Array<{ prefix: string; expectedId: string; expectedHost: string }> = [
      { prefix: 'brave', expectedId: 'brave', expectedHost: 'search.brave.com' },
      { prefix: 'g', expectedId: 'google', expectedHost: 'www.google.com' },
      { prefix: 'ddg', expectedId: 'duckduckgo', expectedHost: 'duckduckgo.com' },
      { prefix: 'bing', expectedId: 'bing', expectedHost: 'www.bing.com' },
      { prefix: 'yt', expectedId: 'youtube', expectedHost: 'www.youtube.com' },
      { prefix: 'wiki', expectedId: 'wikipedia', expectedHost: 'en.wikipedia.org' },
      { prefix: 'gh', expectedId: 'github', expectedHost: 'github.com' },
    ];

    expect(SEARCH_PROVIDER_LIST).toHaveLength(7);

    for (const item of cases) {
      const result = resolveSearchQuery(`${item.prefix} hello world`, 'google');
      expect(result?.provider.id).toBe(item.expectedId);
      expect(result?.cleanQuery).toBe('hello world');
      expect(new URL(result!.targetUrl).host).toBe(item.expectedHost);
    }
  });

  it('handles uppercase prefixes, extra spaces, and special characters safely', () => {
    const yt = resolveSearchQuery('YT   C++ #1 & 2?', 'google');
    expect(yt?.provider.id).toBe('youtube');
    expect(yt?.cleanQuery).toBe('C++ #1 & 2?');
    expect(yt?.targetUrl).toBe(
      'https://www.youtube.com/results?search_query=C%2B%2B%20%231%20%26%202%3F',
    );

    const unicode = resolveSearchQuery('wiki 日本語', 'brave');
    expect(unicode?.provider.id).toBe('wikipedia');
    expect(unicode?.targetUrl).toContain(encodeURIComponent('日本語'));
  });

  it('returns null for empty or whitespace queries', () => {
    expect(resolveSearchQuery('', 'google')).toBeNull();
    expect(resolveSearchQuery('   \t  ', 'google')).toBeNull();
  });

  it('does not treat unknown words before spaces as prefixes', () => {
    const detected = detectPrefixProvider('hello world');
    expect(detected.provider).toBeNull();
    expect(detected.prefix).toBeNull();

    const routed = resolveSearchQuery('unknownprefix query', 'duckduckgo');
    expect(routed?.provider.id).toBe('duckduckgo');
    expect(routed?.cleanQuery).toBe('unknownprefix query');
  });
});
