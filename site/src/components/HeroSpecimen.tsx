import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import release from '../data/release.json';
import styles from './HeroSpecimen.module.css';

type ProfileId = 'general' | 'study' | 'gaming' | 'development';
type StageTab = 'workspace' | 'film';

interface ProfileSpec {
  id: ProfileId;
  name: string;
  defaultProvider: 'Brave' | 'Wikipedia' | 'DuckDuckGo' | 'GitHub';
  focusMinutes: number;
  shortcuts: { code: string; label: string; url: string }[];
  tasks: { id: string; text: string; done: boolean }[];
  note: string;
}

const PROFILES: ProfileSpec[] = [
  {
    id: 'general',
    name: 'General',
    defaultProvider: 'Brave',
    focusMinutes: 25,
    shortcuts: [
      { code: 'BR', label: 'Brave Search', url: 'https://search.brave.com/' },
      { code: 'GH', label: 'GitHub', url: 'https://github.com/' },
      { code: 'YT', label: 'YouTube', url: 'https://www.youtube.com/' },
      { code: 'WP', label: 'Wikipedia', url: 'https://en.wikipedia.org/' },
    ],
    tasks: [
      { id: 'g1', text: 'Inspect manifest permissions before install', done: true },
      { id: 'g2', text: 'Complete one 25-minute focus block', done: false },
    ],
    note: 'Local workspace scratchpad — persisted in chrome.storage.local.',
  },
  {
    id: 'study',
    name: 'Study',
    defaultProvider: 'Wikipedia',
    focusMinutes: 50,
    shortcuts: [
      { code: 'WP', label: 'Wikipedia', url: 'https://en.wikipedia.org/' },
      { code: 'GS', label: 'Google Scholar', url: 'https://scholar.google.com/' },
      { code: 'AX', label: 'arXiv', url: 'https://arxiv.org/' },
      { code: 'MD', label: 'MDN Docs', url: 'https://developer.mozilla.org/' },
    ],
    tasks: [
      { id: 's1', text: 'Summarize chapter notes before break', done: false },
      { id: 's2', text: 'Export research window tabs as JSON', done: false },
    ],
    note: 'Study objectives: define core concepts cleanly before testing recall.',
  },
  {
    id: 'gaming',
    name: 'Gaming',
    defaultProvider: 'DuckDuckGo',
    focusMinutes: 25,
    shortcuts: [
      { code: 'SD', label: 'SteamDB', url: 'https://steamdb.info/' },
      { code: 'TW', label: 'Twitch', url: 'https://www.twitch.tv/' },
      { code: 'YT', label: 'YouTube', url: 'https://www.youtube.com/' },
      { code: 'PC', label: 'PCGamingWiki', url: 'https://www.pcgamingwiki.com/' },
    ],
    tasks: [
      { id: 'm1', text: 'Pin shader config reference tab', done: true },
      { id: 'm2', text: 'Clear idle tabs after session', done: false },
    ],
    note: 'Keybindings, mod list, or server connection notes.',
  },
  {
    id: 'development',
    name: 'Development',
    defaultProvider: 'GitHub',
    focusMinutes: 45,
    shortcuts: [
      { code: 'GH', label: 'GitHub', url: 'https://github.com/' },
      { code: 'MD', label: 'MDN Web API', url: 'https://developer.mozilla.org/' },
      { code: 'TS', label: 'TypeScript', url: 'https://www.typescriptlang.org/docs/' },
      { code: 'MV', label: 'MV3 Reference', url: 'https://developer.chrome.com/docs/extensions/' },
    ],
    tasks: [
      { id: 'd1', text: 'Run typecheck & 47 unit tests before commit', done: false },
      { id: 'd2', text: 'Verify MV3 service worker restart recovery', done: false },
    ],
    note: 'Scratchpad for endpoints, PR notes, and SHA-256 verification.',
  },
];

const PROVIDERS: Record<string, { name: string; build: (q: string) => string }> = {
  yt: { name: 'YouTube', build: (q) => `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}` },
  youtube: { name: 'YouTube', build: (q) => `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}` },
  gh: { name: 'GitHub', build: (q) => `https://github.com/search?q=${encodeURIComponent(q)}&type=repositories` },
  github: { name: 'GitHub', build: (q) => `https://github.com/search?q=${encodeURIComponent(q)}&type=repositories` },
  wiki: { name: 'Wikipedia', build: (q) => `https://en.wikipedia.org/w/index.php?search=${encodeURIComponent(q)}` },
  w: { name: 'Wikipedia', build: (q) => `https://en.wikipedia.org/w/index.php?search=${encodeURIComponent(q)}` },
  ddg: { name: 'DuckDuckGo', build: (q) => `https://duckduckgo.com/?q=${encodeURIComponent(q)}` },
  brave: { name: 'Brave Search', build: (q) => `https://search.brave.com/search?q=${encodeURIComponent(q)}` },
  br: { name: 'Brave Search', build: (q) => `https://search.brave.com/search?q=${encodeURIComponent(q)}` },
  bing: { name: 'Bing', build: (q) => `https://www.bing.com/search?q=${encodeURIComponent(q)}` },
  g: { name: 'Google', build: (q) => `https://www.google.com/search?q=${encodeURIComponent(q)}` },
};

interface PaletteCommand {
  id: string;
  category: string;
  title: string;
  hint: string;
  action: () => void;
}

function resolveRoute(rawQuery: string, defaultProvider: ProfileSpec['defaultProvider']) {
  const trimmed = rawQuery.trim();
  const defaultMap: Record<ProfileSpec['defaultProvider'], string> = {
    Brave: 'brave',
    Wikipedia: 'wiki',
    DuckDuckGo: 'ddg',
    GitHub: 'gh',
  };
  const fallbackKey = defaultMap[defaultProvider];
  if (!trimmed) {
    return {
      provider: PROVIDERS[fallbackKey].name,
      prefixMatched: null as string | null,
      targetUrl: PROVIDERS[fallbackKey].build('braveos mv3'),
    };
  }
  const parts = trimmed.split(/\s+/);
  const first = parts[0].toLowerCase();
  if (parts.length >= 2 && PROVIDERS[first]) {
    const rest = trimmed.slice(parts[0].length).trim();
    return {
      provider: PROVIDERS[first].name,
      prefixMatched: first,
      targetUrl: PROVIDERS[first].build(rest),
    };
  }
  return {
    provider: PROVIDERS[fallbackKey].name,
    prefixMatched: null as string | null,
    targetUrl: PROVIDERS[fallbackKey].build(trimmed),
  };
}

export function HeroSpecimen() {
  const [stageTab, setStageTab] = useState<StageTab>('workspace');
  const [copiedHash, setCopiedHash] = useState(false);

  const [profileId, setProfileId] = useState<ProfileId>('general');
  const [query, setQuery] = useState('yt lofi beats');
  const [tasksByProfile, setTasksByProfile] = useState<Record<ProfileId, ProfileSpec['tasks']>>(() => ({
    general: PROFILES[0].tasks,
    study: PROFILES[1].tasks,
    gaming: PROFILES[2].tasks,
    development: PROFILES[3].tasks,
  }));
  const [notesByProfile, setNotesByProfile] = useState<Record<ProfileId, string>>(() => ({
    general: PROFILES[0].note,
    study: PROFILES[1].note,
    gaming: PROFILES[2].note,
    development: PROFILES[3].note,
  }));

  const [focusRemaining, setFocusRemaining] = useState(25 * 60);
  const [focusRunning, setFocusRunning] = useState(false);

  const [paletteOpen, setPaletteOpen] = useState(false);
  const [paletteQuery, setPaletteQuery] = useState('');
  const [paletteIdx, setPaletteIdx] = useState(0);

  const specimenRef = useRef<HTMLDivElement>(null);
  const paletteInputRef = useRef<HTMLInputElement>(null);

  const activeProfile = PROFILES.find((p) => p.id === profileId) || PROFILES[0];
  const routed = useMemo(
    () => resolveRoute(query, activeProfile.defaultProvider),
    [query, activeProfile.defaultProvider],
  );

  // Sync ticking timer when running
  useEffect(() => {
    if (!focusRunning) return;
    const timer = window.setInterval(() => {
      setFocusRemaining((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [focusRunning]);

  // Scoped Ctrl+K inside specimen container so browser shortcuts remain untouched globally
  useEffect(() => {
    const el = specimenRef.current;
    if (!el) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((open) => !open);
        setPaletteQuery('');
        setPaletteIdx(0);
      } else if (e.key === 'Escape' && paletteOpen) {
        e.preventDefault();
        setPaletteOpen(false);
      }
    };
    el.addEventListener('keydown', onKeyDown);
    return () => el.removeEventListener('keydown', onKeyDown);
  }, [paletteOpen]);

  useEffect(() => {
    if (paletteOpen) {
      paletteInputRef.current?.focus();
    }
  }, [paletteOpen]);

  const toggleTheme = () => {
    const root = document.documentElement;
    const next = root.getAttribute('data-theme') === 'paper' ? 'ink' : 'paper';
    root.setAttribute('data-theme', next);
    try {
      localStorage.setItem('braveos-site-theme', next);
    } catch {}
    const lbl = document.getElementById('theme-toggle-label');
    const btn = document.getElementById('theme-toggle');
    if (lbl) lbl.textContent = next === 'paper' ? 'Paper' : 'Ink';
    if (btn) btn.setAttribute('aria-pressed', String(next === 'paper'));
  };

  const switchProfile = (nextId: ProfileId) => {
    const target = PROFILES.find((p) => p.id === nextId) || PROFILES[0];
    setProfileId(nextId);
    setFocusRunning(false);
    setFocusRemaining(target.focusMinutes * 60);
  };

  const commands: PaletteCommand[] = [
    {
      id: 'theme:toggle',
      category: 'Themes',
      title: 'Cycle theme (Ink / Paper)',
      hint: 'Switch #080808 dark & #F5F5F4 light tokens',
      action: () => toggleTheme(),
    },
    {
      id: 'ws:dev',
      category: 'Workspaces',
      title: 'Switch to Development workspace',
      hint: 'GitHub default search + 45m Pomodoro block',
      action: () => switchProfile('development'),
    },
    {
      id: 'ws:study',
      category: 'Workspaces',
      title: 'Switch to Study workspace',
      hint: 'Wikipedia default search + 50m Pomodoro block',
      action: () => switchProfile('study'),
    },
    {
      id: 'focus:toggle',
      category: 'Focus',
      title: focusRunning ? 'Pause Pomodoro focus timer' : 'Start Pomodoro focus timer',
      hint: 'Backed by timestamps + chrome.alarms in extension',
      action: () => setFocusRunning((r) => !r),
    },
    {
      id: 'search:gh',
      category: 'Search',
      title: 'Route search to GitHub (gh prefix)',
      hint: 'Updates router query to gh braveos',
      action: () => setQuery('gh braveos'),
    },
    {
      id: 'nav:css-lab',
      category: 'Website Rules',
      title: 'Jump to Per-Site CSS Security Validator',
      hint: 'Inspect static presets & test @import blocking',
      action: () => {
        document.getElementById('css-lab')?.scrollIntoView({ behavior: 'smooth' });
      },
    },
    {
      id: 'nav:privacy',
      category: 'Privacy',
      title: 'Audit Manifest V3 permissions',
      hint: '1 default permission (storage) + 6 opt-in capabilities',
      action: () => {
        document.getElementById('privacy')?.scrollIntoView({ behavior: 'smooth' });
      },
    },
  ];

  const filteredCommands = useMemo(() => {
    const q = paletteQuery.trim().toLowerCase();
    if (!q) return commands;
    return commands.filter(
      (c) =>
        c.title.toLowerCase().includes(q) ||
        c.category.toLowerCase().includes(q) ||
        c.hint.toLowerCase().includes(q),
    );
  }, [paletteQuery, focusRunning]);

  const handlePaletteKey = (e: KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setPaletteIdx((i) => Math.min(filteredCommands.length - 1, i + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setPaletteIdx((i) => Math.max(0, i - 1));
    } else if (e.key === 'Enter' && filteredCommands[paletteIdx]) {
      e.preventDefault();
      filteredCommands[paletteIdx].action();
      setPaletteOpen(false);
    }
  };

  const handleCopySha = async () => {
    try {
      await navigator.clipboard.writeText(release.sha256);
    } catch {}
    setCopiedHash(true);
    window.setTimeout(() => setCopiedHash(false), 1500);
  };

  const mm = String(Math.floor(focusRemaining / 60)).padStart(2, '0');
  const ss = String(focusRemaining % 60).padStart(2, '0');

  return (
    <section id="specimen" class={styles.heroSection}>
      <div class="shell">
        <div class={styles.heroHeader}>
          <h1 class={styles.headline}>A quiet new tab and workspace for Chromium.</h1>
          <p class={styles.subcopy}>
            Local-first storage, one default permission, and zero external requests. Built for
            Brave, Chrome, Edge, Arc, and Vivaldi.
          </p>
          <div class={styles.ctaRow}>
            <a href={release.downloadUrl} class="btn btn-primary">
              Download {release.tag} (.zip · {release.zipSizeKb})
            </a>
            <a href={release.repoUrl} target="_blank" rel="noreferrer" class="btn btn-secondary">
              Inspect source on GitHub
            </a>
          </div>

          <div class={styles.verifyStrip} role="group" aria-label="Release verification metadata">
            <span class={styles.verifyItem}>
              <span class={styles.verifyPass}>●</span> Default permission:{' '}
              <code class="mono">storage</code>
            </span>
            <span class={styles.verifySep} aria-hidden="true">|</span>
            <button
              type="button"
              class={`${styles.verifyBtn} mono tabular`}
              onClick={handleCopySha}
              title={release.sha256}
            >
              SHA-256: {release.sha256.slice(0, 10)}…{release.sha256.slice(-6)}{' '}
              <span>[{copiedHash ? 'Copied' : 'Copy'}]</span>
            </button>
            <span class={styles.verifySep} aria-hidden="true">|</span>
            <a href={release.manifestUrl} target="_blank" rel="noreferrer" class={styles.verifyLink}>
              Inspect manifest.json ↗
            </a>
            <span class={styles.verifySep} aria-hidden="true">|</span>
            <a href="#install" class={styles.verifyLink}>
              Unpacked install guide ↓
            </a>
          </div>
        </div>

        <div
          ref={specimenRef}
          tabIndex={0}
          class={styles.specimenFrame}
          aria-label="Interactive BraveOS Workspace Specimen"
        >
          <div class={styles.chromeBar}>
            <div class={styles.chromeTabs} role="tablist" aria-label="Specimen display mode">
              <button
                type="button"
                role="tab"
                aria-selected={stageTab === 'workspace'}
                class={`${styles.chromeTab} ${stageTab === 'workspace' ? styles.chromeTabActive : ''}`}
                onClick={() => setStageTab('workspace')}
              >
                Live Workspace
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={stageTab === 'film'}
                class={`${styles.chromeTab} ${stageTab === 'film' ? styles.chromeTabActive : ''}`}
                onClick={() => setStageTab('film')}
              >
                Launch Film (0:20)
              </button>
            </div>
            <div class={`${styles.chromeMeta} mono`}>
              <span>External suggestions: OFF</span>
              <span aria-hidden="true">·</span>
              <span class="kbd-cap">Ctrl+K</span>
            </div>
          </div>

          {stageTab === 'workspace' ? (
            <div class={styles.workspaceBody}>
              <div class={styles.wsTopBar}>
                <div class={styles.wsLeft}>
                  <span class={styles.wsLogo}>BraveOS</span>
                  <div class={styles.profileGroup} role="group" aria-label="Workspace profiles">
                    {PROFILES.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        class={`${styles.profileBtn} ${p.id === profileId ? styles.profileActive : ''}`}
                        onClick={() => switchProfile(p.id)}
                      >
                        {p.name}
                      </button>
                    ))}
                  </div>
                </div>
                <div class={styles.wsRight}>
                  <button
                    type="button"
                    class={styles.wsPaletteBtn}
                    onClick={() => {
                      setPaletteOpen(true);
                      setPaletteQuery('');
                      setPaletteIdx(0);
                    }}
                  >
                    <span>Command Palette</span>
                    <span class="kbd-cap">Ctrl+K</span>
                  </button>
                  <button type="button" class={styles.wsThemeBtn} onClick={toggleTheme}>
                    Ink / Paper
                  </button>
                </div>
              </div>

              <div class={styles.wsHero}>
                <div class={`${styles.wsClock} tabular`}>12:04</div>
                <div class={styles.wsSearchBox}>
                  <label htmlFor="specimen-search" class="sr-only">
                    Search router preview
                  </label>
                  <span class={`${styles.providerPill} mono`}>{activeProfile.defaultProvider}</span>
                  <input
                    id="specimen-search"
                    type="text"
                    class={styles.wsInput}
                    value={query}
                    onInput={(e) => setQuery((e.target as HTMLInputElement).value)}
                    placeholder="Try prefixes: yt, gh, wiki, ddg, brave..."
                  />
                  {routed.prefixMatched && (
                    <span class={`${styles.routedBadge} mono`}>{routed.provider}</span>
                  )}
                </div>
                <div class={`${styles.routePreview} mono`}>
                  <span>
                    Target URL: <strong>{routed.targetUrl}</strong>
                  </span>
                  <a
                    href={routed.targetUrl}
                    target="_blank"
                    rel="noreferrer"
                    class={styles.openLink}
                  >
                    Open ↗
                  </a>
                </div>
              </div>

              <div class={styles.wsGrid}>
                <div class={styles.wsPanel}>
                  <div class={styles.panelHead}>
                    <span>Shortcuts</span>
                    <span class="mono">{activeProfile.name}</span>
                  </div>
                  <div class={styles.shortcutList}>
                    {activeProfile.shortcuts.map((sc) => (
                      <a
                        key={sc.label}
                        href={sc.url}
                        target="_blank"
                        rel="noreferrer"
                        class={styles.shortcutItem}
                      >
                        <span class={`${styles.shortcutCode} mono`}>{sc.code}</span>
                        <span>{sc.label}</span>
                      </a>
                    ))}
                  </div>
                </div>

                <div class={styles.wsPanel}>
                  <div class={styles.panelHead}>
                    <span>Tasks &amp; Scratchpad</span>
                    <span class="mono">Local only</span>
                  </div>
                  <div class={styles.taskList}>
                    {tasksByProfile[profileId].map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        class={styles.taskRow}
                        onClick={() =>
                          setTasksByProfile((prev) => ({
                            ...prev,
                            [profileId]: prev[profileId].map((item) =>
                              item.id === t.id ? { ...item, done: !item.done } : item,
                            ),
                          }))
                        }
                      >
                        <span class={`${styles.checkMark} ${t.done ? styles.checkDone : ''}`} />
                        <span class={t.done ? styles.taskDoneText : ''}>{t.text}</span>
                      </button>
                    ))}
                  </div>
                  <textarea
                    aria-label="Workspace scratchpad"
                    class={styles.scratchpad}
                    rows={2}
                    value={notesByProfile[profileId]}
                    onInput={(e) => {
                      const val = (e.target as HTMLTextAreaElement).value;
                      setNotesByProfile((prev) => ({ ...prev, [profileId]: val }));
                    }}
                  />
                </div>

                <div class={styles.wsPanel}>
                  <div class={styles.panelHead}>
                    <span>Focus Timer</span>
                    <span class="mono">alarms backed</span>
                  </div>
                  <div class={`${styles.timerFace} tabular`}>
                    {mm}:{ss}
                  </div>
                  <div class={styles.timerActions}>
                    <button
                      type="button"
                      class="btn btn-primary btn-sm"
                      onClick={() => setFocusRunning((r) => !r)}
                    >
                      {focusRunning ? 'Pause' : 'Start Focus'}
                    </button>
                    <button
                      type="button"
                      class="btn btn-secondary btn-sm"
                      onClick={() => {
                        setFocusRunning(false);
                        setFocusRemaining(activeProfile.focusMinutes * 60);
                      }}
                    >
                      Reset
                    </button>
                  </div>
                </div>
              </div>

              {paletteOpen && (
                <div
                  class={styles.paletteBackdrop}
                  onClick={(e) => {
                    if (e.target === e.currentTarget) setPaletteOpen(false);
                  }}
                >
                  <div class={styles.paletteDialog} role="dialog" aria-label="Command Palette">
                    <div class={styles.paletteTop}>
                      <input
                        ref={paletteInputRef}
                        type="text"
                        class={styles.paletteInput}
                        value={paletteQuery}
                        onInput={(e) => {
                          setPaletteQuery((e.target as HTMLInputElement).value);
                          setPaletteIdx(0);
                        }}
                        onKeyDown={handlePaletteKey}
                        placeholder="Type a command across 11 categories..."
                      />
                      <button
                        type="button"
                        class="kbd-cap"
                        onClick={() => setPaletteOpen(false)}
                      >
                        ESC
                      </button>
                    </div>
                    <div class={styles.paletteList}>
                      {filteredCommands.length === 0 ? (
                        <div class={styles.paletteEmpty}>No matching commands</div>
                      ) : (
                        filteredCommands.map((cmd, idx) => (
                          <button
                            key={cmd.id}
                            type="button"
                            class={`${styles.paletteItem} ${idx === paletteIdx ? styles.paletteItemActive : ''}`}
                            onMouseEnter={() => setPaletteIdx(idx)}
                            onClick={() => {
                              cmd.action();
                              setPaletteOpen(false);
                            }}
                          >
                            <div>
                              <div class={styles.paletteTitle}>{cmd.title}</div>
                              <div class={styles.paletteHint}>{cmd.hint}</div>
                            </div>
                            <span class="kbd-cap">{cmd.category}</span>
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div class={styles.filmStage}>
              <video
                class={styles.filmPlayer}
                controls
                preload="none"
                poster="/captures/launch-poster.webp"
              >
                <source src={release.videoMp4Url} type="video/mp4" />
                Your browser does not support embedded MP4 playback.{' '}
                <a href={release.videoMp4Url}>Download the 1080p film</a>.
              </video>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
