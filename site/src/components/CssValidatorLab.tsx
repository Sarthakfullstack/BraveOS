import { useMemo, useState } from 'preact/hooks';
import { WEBSITE_PRESET_LIST, type WebsitePresetId } from '../data/presets';
import { validateCustomCss } from '../lib/validator';
import styles from './CssValidatorLab.module.css';

interface CaptureMeta {
  id: WebsitePresetId;
  summary: string;
  beforeImg: string;
  afterImg: string;
}

const CAPTURES: Record<WebsitePresetId, CaptureMeta> = {
  'youtube-clean': {
    id: 'youtube-clean',
    summary: 'Hides Shorts shelves and home-feed clutter while keeping player and comments intact.',
    beforeImg: '/captures/youtube-clean-before.webp',
    afterImg: '/captures/youtube-clean-after.webp',
  },
  'github-compact': {
    id: 'github-compact',
    summary: 'Tightens repository row vertical density and constrains article reading width to 1120px.',
    beforeImg: '/captures/github-compact-before.webp',
    afterImg: '/captures/github-compact-after.webp',
  },
  'reddit-compact': {
    id: 'reddit-compact',
    summary: 'Hides promotional ad-post elements and centers the feed reading measure to 820px.',
    beforeImg: '/captures/reddit-compact-before.webp',
    afterImg: '/captures/reddit-compact-after.webp',
  },
  'wikipedia-reader': {
    id: 'wikipedia-reader',
    summary: 'Applies comfortable 740px centered measure, serif typography, and 1.72 line height.',
    beforeImg: '/captures/wikipedia-reader-before.webp',
    afterImg: '/captures/wikipedia-reader-after.webp',
  },
};

const ATTACK_CASES = [
  {
    label: 'Test @import',
    payload: "@import url('https://untrusted.example/track.css');\nbody { opacity: 0.9; }",
  },
  {
    label: 'Test external url()',
    payload: 'body {\n  background-image: url("https://collect.example/pixel.png");\n}',
  },
  {
    label: 'Test /* obfuscated */ expression()',
    payload: '/* hide */ a { width: ex/*comment*/pression(alert(1)); }',
  },
];

export function CssValidatorLab() {
  const [selectedId, setSelectedId] = useState<WebsitePresetId>('youtube-clean');
  const [presetActive, setPresetActive] = useState(true);
  const [cssInput, setCssInput] = useState(WEBSITE_PRESET_LIST[0].simplifiedLayoutCss);

  const activePreset =
    WEBSITE_PRESET_LIST.find((p) => p.id === selectedId) || WEBSITE_PRESET_LIST[0];
  const capture = CAPTURES[selectedId];

  const validation = useMemo(() => {
    if (!cssInput.trim()) {
      return { valid: true, errors: [] as string[], empty: true };
    }
    const res = validateCustomCss(cssInput);
    return { ...res, empty: false };
  }, [cssInput]);

  const handleSelectPreset = (id: WebsitePresetId) => {
    const next = WEBSITE_PRESET_LIST.find((p) => p.id === id) || WEBSITE_PRESET_LIST[0];
    setSelectedId(id);
    setCssInput(next.simplifiedLayoutCss);
    setPresetActive(true);
  };

  return (
    <section id="css-lab" class="section">
      <div class="shell">
        <div class="section-header">
          <h2 class="section-title">Reshape noisy websites without running user JavaScript.</h2>
          <p class="section-copy">
            BraveOS injects validated static CSS via{' '}
            <code class="mono">chrome.scripting.insertCSS</code>—never arbitrary scripts and never
            remote stylesheets. Inspect the preset captures or attack the live{' '}
            <code class="mono">validator.ts</code> parser below.
          </p>
        </div>

        <div class={styles.labFrame}>
          <div class={styles.presetTabs} role="tablist" aria-label="Website CSS presets">
            {WEBSITE_PRESET_LIST.map((preset) => (
              <button
                key={preset.id}
                type="button"
                role="tab"
                aria-selected={preset.id === selectedId}
                class={`${styles.presetTab} ${preset.id === selectedId ? styles.presetTabActive : ''}`}
                onClick={() => handleSelectPreset(preset.id)}
              >
                <span>{preset.label}</span>
                <span class={`${styles.domainTag} mono`}>{preset.domain}</span>
              </button>
            ))}
          </div>

          <div class={styles.splitGrid}>
            <div class={styles.captureCol}>
              <div class={styles.colTopBar}>
                <span class={`${styles.colLabel} mono`}>
                  Visual comparison · {activePreset.domain}
                </span>
                <div class={styles.binarySwitch} role="group" aria-label="Preset state toggle">
                  <button
                    type="button"
                    class={`${styles.switchBtn} ${!presetActive ? styles.switchBtnActive : ''}`}
                    onClick={() => setPresetActive(false)}
                  >
                    Original Page
                  </button>
                  <button
                    type="button"
                    class={`${styles.switchBtn} ${presetActive ? styles.switchBtnActive : ''}`}
                    onClick={() => setPresetActive(true)}
                  >
                    BraveOS Preset Active
                  </button>
                </div>
              </div>

              <div class={styles.captureViewport}>
                <img
                  src={presetActive ? capture.afterImg : capture.beforeImg}
                  alt={`${activePreset.label} — ${presetActive ? 'BraveOS preset active' : 'Original layout'}`}
                  loading="lazy"
                  decoding="async"
                  width={960}
                  height={600}
                  class={styles.captureImg}
                />
              </div>

              <div class={styles.captureMeta}>
                <p class={styles.captureDesc}>{capture.summary}</p>
                <div class={`${styles.specMeta} mono`}>
                  <span>Font: {activePreset.defaultFont}</span>
                  <span>
                    Width: {activePreset.defaultReadingWidthPx ? `${activePreset.defaultReadingWidthPx}px` : 'full'}
                  </span>
                </div>
              </div>
            </div>

            <div class={styles.validatorCol}>
              <div class={styles.colTopBar}>
                <label htmlFor="css-validator-input" class={`${styles.colLabel} mono`}>
                  Live validator.ts sandbox (editable)
                </label>
                <button
                  type="button"
                  class={styles.resetBtn}
                  onClick={() => setCssInput(activePreset.simplifiedLayoutCss)}
                >
                  Reset preset CSS
                </button>
              </div>

              <textarea
                id="css-validator-input"
                class={`${styles.cssEditor} mono`}
                spellcheck={false}
                value={cssInput}
                onInput={(e) => setCssInput((e.target as HTMLTextAreaElement).value)}
              />

              <div class={styles.attackRow}>
                {ATTACK_CASES.map((atk) => (
                  <button
                    key={atk.label}
                    type="button"
                    class={styles.attackBtn}
                    onClick={() => setCssInput(atk.payload)}
                  >
                    {atk.label}
                  </button>
                ))}
              </div>

              <div
                aria-live="polite"
                class={`${styles.verdictBox} ${
                  validation.empty
                    ? ''
                    : validation.valid
                      ? styles.verdictPass
                      : styles.verdictFail
                }`}
              >
                {validation.empty ? (
                  <span class="mono">Enter CSS rules above or run an attack payload to test validation.</span>
                ) : validation.valid ? (
                  <span class="mono">
                    PASS — Static CSS cleared brace balance, comment-stripper, and remote-fetch checks ({cssInput.length} / 16384 chars).
                  </span>
                ) : (
                  <div class={styles.errorList}>
                    <div class="mono">BLOCKED — Injection refused before insertCSS:</div>
                    {validation.errors.map((err) => (
                      <div key={err} class={styles.errorItem}>
                        {err}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
