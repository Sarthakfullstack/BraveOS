import { logger } from '@/src/shared/logger';
import type { ExtensionStatusResponse, RuntimeAckResponse, RuntimeMessage } from '@/src/messaging/protocol';

interface ChromeRuntimeLike {
  id?: string;
  getManifest(): { version: string };
  getURL(path: string): string;
  sendMessage(message: unknown): Promise<unknown>;
  openOptionsPage?: () => Promise<void>;
}

interface ChromeTabsLike {
  create(createProperties: { url?: string }): Promise<{ id?: number }>;
  update?(tabId: number, updateProperties: { url?: string }): Promise<unknown>;
}

interface ChromeWindowsLike {
  create(createData: {
    url: string;
    type?: 'popup' | 'normal';
    width?: number;
    height?: number;
    focused?: boolean;
  }): Promise<{ id?: number }>;
}

function getChromeGlobal(): {
  runtime?: ChromeRuntimeLike;
  tabs?: ChromeTabsLike;
  windows?: ChromeWindowsLike;
} {
  return (globalThis as {
    chrome?: {
      runtime?: ChromeRuntimeLike;
      tabs?: ChromeTabsLike;
      windows?: ChromeWindowsLike;
    };
  }).chrome ?? {};
}

export const browserRuntime = {
  isExtensionContext(): boolean {
    return Boolean(getChromeGlobal().runtime?.id);
  },

  getVersion(): string {
    try {
      return getChromeGlobal().runtime?.getManifest().version ?? '1.0.0';
    } catch {
      return '1.0.0';
    }
  },

  getExtensionPageUrl(path: string): string {
    const cleanPath = path.replace(/^\/+/, '');
    const runtime = getChromeGlobal().runtime;
    if (runtime?.id) {
      return runtime.getURL(cleanPath);
    }
    return `/${cleanPath}`;
  },

  async sendMessage<T = RuntimeAckResponse>(message: RuntimeMessage): Promise<T | null> {
    const runtime = getChromeGlobal().runtime;
    if (!runtime?.id) {
      return null;
    }
    try {
      const response = await runtime.sendMessage(message);
      return response as T;
    } catch (error) {
      logger.warn('browserRuntime', `Failed to send message ${message.type}`, error);
      return null;
    }
  },

  async openNewTab(url?: string): Promise<void> {
    const chrome = getChromeGlobal();
    const targetUrl = url ?? (chrome.runtime?.id ? chrome.runtime.getURL('newtab.html') : undefined);
    if (chrome.tabs?.create) {
      await chrome.tabs.create(targetUrl ? { url: targetUrl } : {});
      return;
    }
    if (typeof window !== 'undefined') {
      window.open(targetUrl ?? window.location.href, '_blank', 'noopener');
    }
  },

  async navigateCurrentTab(url: string, openInNewTab = false): Promise<void> {
    if (openInNewTab) {
      await this.openNewTab(url);
      return;
    }
    if (typeof window !== 'undefined') {
      window.location.assign(url);
    }
  },

  async openStandalonePaletteWindow(): Promise<void> {
    const chrome = getChromeGlobal();
    const paletteUrl = this.getExtensionPageUrl('palette.html');

    if (chrome.windows?.create) {
      try {
        await chrome.windows.create({
          url: paletteUrl,
          type: 'popup',
          width: 680,
          height: 520,
          focused: true,
        });
        return;
      } catch (error) {
        logger.warn('browserRuntime', 'Popup window creation failed; falling back to tab', error);
      }
    }

    await this.openNewTab(paletteUrl);
  },

  async getStatus(): Promise<ExtensionStatusResponse> {
    const remote = await this.sendMessage<ExtensionStatusResponse>({
      type: 'GET_EXTENSION_STATUS',
    });
    if (remote && remote.ok) {
      return remote;
    }
    return {
      ok: true,
      version: this.getVersion(),
      isExtensionContext: this.isExtensionContext(),
      timestamp: Date.now(),
    };
  },
};
