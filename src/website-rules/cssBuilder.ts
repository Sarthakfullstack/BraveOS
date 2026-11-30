import type { WebsiteFontPreference, WebsiteRule } from '@/src/types/state';
import { WEBSITE_PRESETS } from './presets';
import { validateCustomCss } from './validator';

function buildFontCss(fontFamily: WebsiteFontPreference): string {
  switch (fontFamily) {
    case 'system-sans':
      return `body, main, article, p { font-family: 'Segoe UI Variable Text', 'Segoe UI', system-ui, -apple-system, sans-serif !important; }`;
    case 'serif':
      return `article, main, p, .mw-body-content { font-family: Georgia, Cambria, 'Times New Roman', serif !important; }`;
    case 'monospace':
      return `body, main, article, p { font-family: 'Cascadia Code', 'Consolas', ui-monospace, monospace !important; }`;
    default:
      return '';
  }
}

function buildReadingWidthCss(readingWidthPx: number | null): string {
  if (!readingWidthPx) return '';
  const safeWidth = Math.max(480, Math.min(1600, Math.round(readingWidthPx)));
  return `main, article, #content, .mw-page-container-inner { max-width: ${safeWidth}px !important; margin-left: auto !important; margin-right: auto !important; }`;
}

export function compileWebsiteRuleCss(rule: WebsiteRule): string {
  if (!rule.enabled) {
    return '';
  }

  const blocks: string[] = [];

  if (rule.simplifiedLayout && rule.presetId && WEBSITE_PRESETS[rule.presetId]) {
    blocks.push(WEBSITE_PRESETS[rule.presetId].simplifiedLayoutCss);
  }

  const fontCss = buildFontCss(rule.fontFamily);
  if (fontCss) {
    blocks.push(fontCss);
  }

  const widthCss = buildReadingWidthCss(rule.readingWidthPx);
  if (widthCss) {
    blocks.push(widthCss);
  }

  if (rule.customCss.trim()) {
    const check = validateCustomCss(rule.customCss);
    if (check.valid) {
      blocks.push(rule.customCss.trim());
    }
  }

  return blocks.join('\n\n').trim();
}

export function matchWebsiteRuleForUrl(
  rules: WebsiteRule[],
  rawUrl: string,
): WebsiteRule | null {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return null;
    }
    const host = parsed.hostname.toLowerCase().replace(/^www\./, '');
    return (
      rules.find((rule) => {
        if (!rule.enabled) return false;
        const ruleHost = rule.domain.toLowerCase().replace(/^www\./, '');
        return host === ruleHost || host.endsWith(`.${ruleHost}`);
      }) ?? null
    );
  } catch {
    return null;
  }
}
