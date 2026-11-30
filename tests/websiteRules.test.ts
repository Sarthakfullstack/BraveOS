import { afterEach, describe, expect, it, vi } from 'vitest';
import { scriptingAdapter } from '@/src/browser/scripting';
import type { WebsiteRule } from '@/src/types/state';
import { compileWebsiteRuleCss, matchWebsiteRuleForUrl } from '@/src/website-rules/cssBuilder';
import { isCustomizableUrl, normalizeWebsiteDomain, validateCustomCss } from '@/src/website-rules/validator';

describe('Website Rules Engine — validator, compiler & scripting', () => {
  const originalChrome = (globalThis as { chrome?: unknown }).chrome;

  afterEach(() => {
    (globalThis as { chrome?: unknown }).chrome = originalChrome;
  });

  it('normalizes public domains and rejects browser internal or store domains', () => {
    expect(normalizeWebsiteDomain('https://www.GitHub.com/user/repo')).toBe('github.com');
    expect(normalizeWebsiteDomain('en.wikipedia.org')).toBe('en.wikipedia.org');
    expect(normalizeWebsiteDomain('brave://settings')).toBeNull();
    expect(normalizeWebsiteDomain('chromewebstore.google.com')).toBeNull();
    expect(isCustomizableUrl('https://chrome.google.com/webstore')).toBe(false);
    expect(isCustomizableUrl('https://en.wikipedia.org/wiki/Test')).toBe(true);
  });

  it('rejects @import, url(), comment-obfuscated directives, and unbalanced CSS', () => {
    expect(validateCustomCss('body { color: #f0f0f0; }').valid).toBe(true);
    expect(validateCustomCss('@import url("https://evil.test/x.css");').valid).toBe(false);
    expect(validateCustomCss('@/*bypass*/import "evil.css";').valid).toBe(false);
    expect(validateCustomCss('body { background: url(https://tracker.test/p.png); }').valid).toBe(false);
    expect(validateCustomCss('body { color: red;').valid).toBe(false);
    expect(validateCustomCss('body { color: red; }}').valid).toBe(false);
  });

  it('compiles enabled rules safely and matches subdomains accurately', () => {
    const rule: WebsiteRule = {
      id: 'rule-1',
      domain: 'en.wikipedia.org',
      label: 'Wikipedia (Reader)',
      enabled: true,
      presetId: 'wikipedia-reader',
      simplifiedLayout: true,
      fontFamily: 'serif',
      readingWidthPx: 740,
      customCss: 'body { line-height: 1.7; }',
      updatedAt: 1000,
    };

    const css = compileWebsiteRuleCss(rule);
    expect(css).toContain('max-width: 740px');
    expect(css).toContain('Georgia');
    expect(css).toContain('line-height: 1.7');

    expect(matchWebsiteRuleForUrl([rule], 'https://en.wikipedia.org/wiki/Vijayanagara')?.id).toBe('rule-1');
    expect(matchWebsiteRuleForUrl([rule], 'https://github.com/')?.id).toBeUndefined();
  });

  it('injects and removes CSS only when scripting and domain origin permissions are granted', async () => {
    const insertCSS = vi.fn().mockResolvedValue(undefined);
    const removeCSS = vi.fn().mockResolvedValue(undefined);

    const rule: WebsiteRule = {
      id: 'rule-yt',
      domain: 'youtube.com',
      label: 'YouTube',
      enabled: true,
      presetId: 'youtube-clean',
      simplifiedLayout: true,
      fontFamily: 'default',
      readingWidthPx: null,
      customCss: '',
      updatedAt: 1000,
    };

    (globalThis as { chrome?: unknown }).chrome = {
      permissions: { contains: vi.fn().mockResolvedValue(false) },
      scripting: { insertCSS, removeCSS },
    };

    expect(await scriptingAdapter.injectRuleIntoTab(1, 'https://www.youtube.com/', rule)).toBe(false);
    expect(insertCSS).not.toHaveBeenCalled();

    (globalThis as { chrome?: unknown }).chrome = {
      permissions: { contains: vi.fn().mockResolvedValue(true) },
      scripting: { insertCSS, removeCSS },
    };

    expect(await scriptingAdapter.injectRuleIntoTab(1, 'https://www.youtube.com/', rule)).toBe(true);
    expect(insertCSS).toHaveBeenCalledTimes(1);
  });
});
