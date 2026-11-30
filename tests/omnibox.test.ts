import { describe, expect, it } from 'vitest';
import { buildOmniboxSuggestions, resolveOmniboxInput } from '@/src/search/omnibox';

describe('omnibox keyword integration', () => {
  it('builds suggestions for empty, plain, and prefixed queries with XML escaping', () => {
    const empty = buildOmniboxSuggestions('', 'brave');
    expect(empty.map((s) => s.content)).toEqual(['home', 'palette']);

    const prefixed = buildOmniboxSuggestions('yt A & B <C>', 'brave');
    expect(prefixed).toHaveLength(1);
    expect(prefixed[0]?.description).toContain('Search YouTube for');
    expect(prefixed[0]?.description).toContain('A &amp; B &lt;C&gt;');

    const plain = buildOmniboxSuggestions('react', 'google');
    expect(plain[0]?.description).toContain('Search Google');
    expect(plain.some((s) => s.content === 'gh react')).toBe(true);
  });

  it('resolves home, palette, and routed search URLs', () => {
    expect(resolveOmniboxInput('', 'brave')).toEqual({ kind: 'open-home' });
    expect(resolveOmniboxInput('home', 'brave')).toEqual({ kind: 'open-home' });
    expect(resolveOmniboxInput('palette', 'brave')).toEqual({ kind: 'open-palette' });
    expect(resolveOmniboxInput('gh wxt-dev/wxt', 'brave')).toEqual({
      kind: 'navigate',
      url: 'https://github.com/search?q=wxt-dev%2Fwxt&type=repositories',
    });
  });
});
