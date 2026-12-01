// Synced from ../src/website-rules/presets.ts by scripts/sync-core.mjs
export type WebsiteFontPreference = 'default' | 'system-sans' | 'serif' | 'monospace';
export type WebsitePresetId = 'youtube-clean' | 'github-compact' | 'reddit-compact' | 'wikipedia-reader';

export interface WebsitePresetDefinition {
  id: WebsitePresetId;
  domain: string;
  label: string;
  description: string;
  defaultFont: WebsiteFontPreference;
  defaultReadingWidthPx: number | null;
  simplifiedLayoutCss: string;
}

export const WEBSITE_PRESETS: Record<WebsitePresetId, WebsitePresetDefinition> = {
  'youtube-clean': {
    id: 'youtube-clean',
    domain: 'youtube.com',
    label: 'YouTube (Clean)',
    description: 'Optionally hides Shorts shelves and reduces home-feed visual clutter safely.',
    defaultFont: 'default',
    defaultReadingWidthPx: null,
    simplifiedLayoutCss: `
/* BraveOS YouTube Clean Preset (fails gracefully if markup changes) */
ytd-rich-section-renderer:has(ytd-rich-shelf-renderer[is-shorts]),
ytd-reel-shelf-renderer,
#shorts-container {
  display: none !important;
}
`.trim(),
  },
  'github-compact': {
    id: 'github-compact',
    domain: 'github.com',
    label: 'GitHub (Compact)',
    description: 'Subtle compact spacing and clean typography refinements for repositories.',
    defaultFont: 'system-sans',
    defaultReadingWidthPx: 1120,
    simplifiedLayoutCss: `
/* BraveOS GitHub Compact Preset */
.Box-row,
.js-navigation-item {
  padding-top: 6px !important;
  padding-bottom: 6px !important;
}
`.trim(),
  },
  'reddit-compact': {
    id: 'reddit-compact',
    domain: 'reddit.com',
    label: 'Reddit (Compact)',
    description: 'Reduces promotional clutter and centers main feed reading width.',
    defaultFont: 'system-sans',
    defaultReadingWidthPx: 820,
    simplifiedLayoutCss: `
/* BraveOS Reddit Compact Preset */
shreddit-ad-post,
[data-testid="ad-post"] {
  display: none !important;
}
`.trim(),
  },
  'wikipedia-reader': {
    id: 'wikipedia-reader',
    domain: 'en.wikipedia.org',
    label: 'Wikipedia (Reader)',
    description: 'Comfortable centered reading measure and generous line height.',
    defaultFont: 'serif',
    defaultReadingWidthPx: 740,
    simplifiedLayoutCss: `
/* BraveOS Wikipedia Reader Preset */
#mw-content-text p {
  line-height: 1.72 !important;
  font-size: 16px !important;
}
`.trim(),
  },
};

export const WEBSITE_PRESET_LIST: WebsitePresetDefinition[] = Object.values(WEBSITE_PRESETS);
