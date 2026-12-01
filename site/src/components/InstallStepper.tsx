import { useState } from 'preact/hooks';
import release from '../data/release.json';
import styles from './InstallStepper.module.css';

type BrowserTarget = 'brave' | 'chrome' | 'edge' | 'source';

interface BrowserMeta {
  id: BrowserTarget;
  label: string;
  extensionsUrl: string;
}

const BROWSERS: BrowserMeta[] = [
  { id: 'brave', label: 'Brave', extensionsUrl: 'brave://extensions' },
  { id: 'chrome', label: 'Chrome', extensionsUrl: 'chrome://extensions' },
  { id: 'edge', label: 'Edge', extensionsUrl: 'edge://extensions' },
  { id: 'source', label: 'Build from Source', extensionsUrl: 'brave://extensions' },
];

export function InstallStepper() {
  const [target, setTarget] = useState<BrowserTarget>('brave');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const active = BROWSERS.find((b) => b.id === target) || BROWSERS[0];

  const copyText = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {}
    setCopiedId(id);
    window.setTimeout(() => {
      setCopiedId((cur) => (cur === id ? null : cur));
    }, 1500);
  };

  const verifyCmd = `certutil -hashfile ${release.zipFilename} SHA256`;

  return (
    <section id="install" class="section">
      <div class="shell">
        <div class="section-header">
          <h2 class="section-title">Install via Load Unpacked in under a minute</h2>
          <p class="section-copy">
            Distributed directly through GitHub Releases so every byte is verifiable before loading.
            Manual archive updates apply until Chrome Web Store review is published.
          </p>
        </div>

        <div class={styles.installerBox}>
          <div class={styles.browserTabs} role="tablist" aria-label="Target browser">
            {BROWSERS.map((b) => (
              <button
                key={b.id}
                type="button"
                role="tab"
                aria-selected={b.id === target}
                class={`${styles.browserTab} ${b.id === target ? styles.browserTabActive : ''}`}
                onClick={() => setTarget(b.id)}
              >
                {b.label}
              </button>
            ))}
          </div>

          {target !== 'source' ? (
            <ol class={styles.stepsGrid}>
              <li class={styles.step}>
                <div class={`${styles.stepIndex} mono`}>Step 1</div>
                <h3 class={styles.stepTitle}>Download and unzip release {release.tag}</h3>
                <p class={styles.stepDesc}>
                  Download{' '}
                  <a href={release.downloadUrl} class={styles.stepLink}>
                    {release.zipFilename} ({release.zipSizeKb})
                  </a>{' '}
                  and extract it to a permanent folder.
                </p>
                <div class={styles.codeBar}>
                  <code class="mono">{verifyCmd}</code>
                  <button
                    type="button"
                    class={styles.copyBtn}
                    onClick={() => copyText('sha-cmd', verifyCmd)}
                  >
                    {copiedId === 'sha-cmd' ? 'Copied' : 'Copy'}
                  </button>
                </div>
              </li>

              <li class={styles.step}>
                <div class={`${styles.stepIndex} mono`}>Step 2</div>
                <h3 class={styles.stepTitle}>Open {active.label} extensions page</h3>
                <p class={styles.stepDesc}>
                  Chromium blocks clickable internal links from web pages. Copy the address below and
                  paste it into a new tab.
                </p>
                <div class={styles.codeBar}>
                  <code class="mono">{active.extensionsUrl}</code>
                  <button
                    type="button"
                    class={styles.copyBtn}
                    onClick={() => copyText('ext-url', active.extensionsUrl)}
                  >
                    {copiedId === 'ext-url' ? 'Copied' : 'Copy'}
                  </button>
                </div>
              </li>

              <li class={styles.step}>
                <div class={`${styles.stepIndex} mono`}>Step 3</div>
                <h3 class={styles.stepTitle}>Enable Developer mode</h3>
                <p class={styles.stepDesc}>
                  Flip the <strong>Developer mode</strong> toggle in the top-right corner of{' '}
                  <code class="mono">{active.extensionsUrl}</code>.
                </p>
              </li>

              <li class={styles.step}>
                <div class={`${styles.stepIndex} mono`}>Step 4</div>
                <h3 class={styles.stepTitle}>Click Load unpacked</h3>
                <p class={styles.stepDesc}>
                  Select the extracted folder containing <code class="mono">manifest.json</code>.
                  Open a new tab (<span class="kbd-cap">Ctrl+T</span>) to start BraveOS.
                </p>
              </li>
            </ol>
          ) : (
            <div class={styles.sourceWrap}>
              <p class={styles.stepDesc}>
                Build the Manifest V3 bundle from the root extension repository using Node.js 20+,
                then load <code class="mono">.output/chrome-mv3</code> via{' '}
                <code class="mono">brave://extensions</code>.
              </p>
              <div class={styles.sourceBlock}>
                <pre class="mono">
{`git clone ${release.repoUrl}.git
cd BraveOS
npm install
npm test && npm run build`}
                </pre>
                <button
                  type="button"
                  class={styles.copyBtn}
                  onClick={() =>
                    copyText(
                      'build-cmd',
                      `git clone ${release.repoUrl}.git\ncd BraveOS\nnpm install\nnpm test && npm run build`,
                    )
                  }
                >
                  {copiedId === 'build-cmd' ? 'Copied' : 'Copy commands'}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
