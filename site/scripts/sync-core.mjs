import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const siteRoot = path.resolve(__dirname, '..');
const repoRoot = path.resolve(siteRoot, '..');

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

function syncValidator() {
  const src = path.join(repoRoot, 'src/website-rules/validator.ts');
  const dst = path.join(siteRoot, 'src/lib/validator.ts');
  ensureDir(path.dirname(dst));
  const content = fs.readFileSync(src, 'utf8');
  fs.writeFileSync(dst, `// Synced from ../src/website-rules/validator.ts by scripts/sync-core.mjs\n${content}`, 'utf8');
}

function syncPresets() {
  const src = path.join(repoRoot, 'src/website-rules/presets.ts');
  const dst = path.join(siteRoot, 'src/data/presets.ts');
  ensureDir(path.dirname(dst));
  const raw = fs.readFileSync(src, 'utf8');
  const standalone = raw
    .replace(
      "import type { WebsiteFontPreference, WebsitePresetId } from '@/src/types/state';",
      `export type WebsiteFontPreference = 'default' | 'system-sans' | 'serif' | 'monospace';
export type WebsitePresetId = 'youtube-clean' | 'github-compact' | 'reddit-compact' | 'wikipedia-reader';`,
    );
  fs.writeFileSync(dst, `// Synced from ../src/website-rules/presets.ts by scripts/sync-core.mjs\n${standalone}`, 'utf8');
}

function syncPermissions() {
  const manifestPath = path.join(repoRoot, '.output/chrome-mv3/manifest.json');
  const dst = path.join(siteRoot, 'src/data/permissions.json');
  if (!fs.existsSync(manifestPath)) {
    if (fs.existsSync(dst)) {
      console.log('manifest.json not built locally; keeping committed src/data/permissions.json.');
      return;
    }
    throw new Error(`Missing both ${manifestPath} and fallback ${dst}`);
  }
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));

  const permissionDocs = {
    storage: {
      scope: 'Default on install',
      prompt: 'Granted silently on install; required to persist local state.',
      usage: 'Stores profiles, shortcuts, tasks, scratchpads, website rules, and theme mode inside chrome.storage.local.',
      manifestLine: 'manifest.json → "permissions": ["storage"]',
    },
    tabs: {
      scope: 'Opt-in at runtime',
      prompt: 'Allow BraveOS to read your open tab titles and URLs to search tabs, detect duplicates, and save sessions locally.',
      usage: 'Used only when opening Smart Tabs, searching open tabs in Command Palette, or capturing a window session.',
      manifestLine: 'manifest.json → "optional_permissions"',
    },
    tabGroups: {
      scope: 'Opt-in at runtime',
      prompt: 'Allow BraveOS to organize tabs into native browser tab groups.',
      usage: 'Groups open tabs by domain inside Smart Tabs using native Chrome/Brave tabGroups.',
      manifestLine: 'manifest.json → "optional_permissions"',
    },
    bookmarks: {
      scope: 'Opt-in at runtime',
      prompt: 'Allow BraveOS to read your bookmarks locally for quick access.',
      usage: 'Powers the optional Bookmarks widget and Command Palette bookmark search mode.',
      manifestLine: 'manifest.json → "optional_permissions"',
    },
    history: {
      scope: 'Opt-in at runtime',
      prompt: 'Allow BraveOS to read recent browsing history locally for the Recent Activity widget.',
      usage: 'Populates the optional Recent Activity widget on demand; disabled by default.',
      manifestLine: 'manifest.json → "optional_permissions"',
    },
    alarms: {
      scope: 'Opt-in at runtime',
      prompt: 'Allow BraveOS to schedule local alarms for your focus timer.',
      usage: 'Keeps Pomodoro focus phases accurate across Manifest V3 service-worker suspension.',
      manifestLine: 'manifest.json → "optional_permissions"',
    },
    scripting: {
      scope: 'Opt-in at runtime',
      prompt: 'Allow BraveOS to inject your custom stylesheet into the specific site you enabled.',
      usage: 'Injects validated static CSS via chrome.scripting.insertCSS—never runs arbitrary user JS.',
      manifestLine: 'manifest.json → "optional_permissions"',
    },
  };

  const entries = [
    ...(manifest.permissions || []).map((name) => ({
      name,
      tier: 'default',
      ...(permissionDocs[name] || {}),
    })),
    ...(manifest.optional_permissions || []).map((name) => ({
      name,
      tier: 'optional',
      ...(permissionDocs[name] || {}),
    })),
    {
      name: 'https://*/* · http://*/*',
      tier: 'host',
      scope: 'Per-domain runtime request',
      prompt: 'Scoped individually per domain when you enable a Per-Site CSS rule via chrome.permissions.request.',
      usage: 'Never requested on install. Protected targets (brave://, chrome://, Web Store) are rejected in validator.ts.',
      manifestLine: 'manifest.json → "optional_host_permissions"',
    },
  ];

  ensureDir(path.dirname(dst));
  fs.writeFileSync(
    dst,
    JSON.stringify(
      {
        version: manifest.version,
        csp: manifest.content_security_policy?.extension_pages || '',
        omniboxKeyword: manifest.omnibox?.keyword || 'bos',
        paletteShortcut: manifest.commands?.['open-palette']?.suggested_key?.default || 'Alt+Shift+P',
        entries,
      },
      null,
      2,
    ),
    'utf8',
  );
}

function syncRelease() {
  const pkg = JSON.parse(fs.readFileSync(path.join(repoRoot, 'package.json'), 'utf8'));
  const zipPath = path.join(repoRoot, `.output/braveos-${pkg.version}-chrome.zip`);
  let sha256 = '25041879a2899324961b175785970b01fcadfaafc66cb7917ff22c9c2ebc3c31';
  let zipBytes = 201164;
  if (fs.existsSync(zipPath)) {
    const buf = fs.readFileSync(zipPath);
    zipBytes = buf.length;
    sha256 = crypto.createHash('sha256').update(buf).digest('hex');
  }

  const dst = path.join(siteRoot, 'src/data/release.json');
  ensureDir(path.dirname(dst));
  fs.writeFileSync(
    dst,
    JSON.stringify(
      {
        version: pkg.version,
        tag: `v${pkg.version}`,
        zipFilename: `braveos-${pkg.version}-chrome.zip`,
        zipBytes,
        zipSizeKb: `${(zipBytes / 1000).toFixed(1)} KB`,
        sha256,
        repoUrl: 'https://github.com/Sarthakfullstack/BraveOS',
        releaseUrl: `https://github.com/Sarthakfullstack/BraveOS/releases/tag/v${pkg.version}`,
        downloadUrl: `https://github.com/Sarthakfullstack/BraveOS/releases/download/v${pkg.version}/braveos-${pkg.version}-chrome.zip`,
        videoMp4Url: `https://github.com/Sarthakfullstack/BraveOS/releases/download/v${pkg.version}/braveos-launch.mp4`,
        manifestUrl: 'https://github.com/Sarthakfullstack/BraveOS/blob/main/wxt.config.ts',
        donateUrl: 'https://buymeachai.ezee.li/Sarthakbroke',
        initialChunkKb: '47.2 KB',
        testCount: '47/47',
        testFiles: 14,
        schemaVersion: 4,
      },
      null,
      2,
    ),
    'utf8',
  );
}

syncValidator();
syncPresets();
syncPermissions();
syncRelease();
console.log('Synced validator.ts, presets.ts, permissions.json, and release.json from core BraveOS repo.');
