import { browser } from 'wxt/browser';
import { defineBackground } from 'wxt/utils/define-background';
import { FOCUS_ALARM_NAME } from '@/src/browser/alarms';
import { scriptingAdapter } from '@/src/browser/scripting';
import { dispatchRuntimeMessage } from '@/src/messaging/handler';
import { completeFocusBlock, reconcileTimerState } from '@/src/productivity/timer';
import { buildOmniboxSuggestions, resolveOmniboxInput } from '@/src/search/omnibox';
import { logger } from '@/src/shared/logger';
import { storageRepository } from '@/src/storage/repository';
import { matchWebsiteRuleForUrl } from '@/src/website-rules/cssBuilder';
import type { SearchProviderId } from '@/src/types/state';

async function openPaletteFallbackWindow(): Promise<void> {
  const paletteUrl = browser.runtime.getURL('/palette.html');
  try {
    await browser.windows.create({
      url: paletteUrl,
      type: 'popup',
      width: 680,
      height: 520,
      focused: true,
    });
  } catch (error) {
    logger.warn('background', 'Popup window failed, opening palette in tab.', error);
    await browser.tabs.create({ url: paletteUrl });
  }
}

async function getActiveDefaultProvider(): Promise<SearchProviderId> {
  try {
    const { state } = await storageRepository.loadState();
    const active = state.profiles.find((p) => p.id === state.activeProfileId) ?? state.profiles[0];
    return active?.defaultSearchProvider ?? 'brave';
  } catch {
    return 'brave';
  }
}

async function handleFocusTimerReconciliation(forceCompleteIfRunning = false): Promise<void> {
  try {
    const { state } = await storageRepository.loadState();
    const now = Date.now();

    if (forceCompleteIfRunning && state.focusTimer.status === 'running') {
      const endTs = state.focusTimer.endTimestamp ?? now;
      if (now + 1500 >= endTs) {
        const next = completeFocusBlock(state, now);
        await storageRepository.saveState(next);
        logger.info('background', 'Completed focus timer block via background alarm.');
        return;
      }
    }

    const reconciled = reconcileTimerState(state, now);
    if (reconciled.changed) {
      await storageRepository.saveState(reconciled.state);
    }
  } catch (error) {
    logger.error('background', 'Failed to reconcile focus timer state.', error);
  }
}

export default defineBackground(() => {
  browser.runtime.onInstalled.addListener((details) => {
    logger.info('background', `BraveOS installed/updated (${details.reason})`);
  });

  if (browser.runtime.onStartup) {
    browser.runtime.onStartup.addListener(() => {
      void handleFocusTimerReconciliation(false);
    });
  }

  if (browser.alarms) {
    browser.alarms.onAlarm.addListener((alarm) => {
      if (alarm.name === FOCUS_ALARM_NAME) {
        void handleFocusTimerReconciliation(true);
      }
    });
  }

  if (browser.tabs?.onUpdated) {
    browser.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
      if (changeInfo.status !== 'complete' && !changeInfo.url) {
        return;
      }
      const targetUrl = changeInfo.url ?? tab.url;
      if (!targetUrl) return;

      void (async () => {
        const { state } = await storageRepository.loadState();
        const rule = matchWebsiteRuleForUrl(state.websiteRules, targetUrl);
        if (rule) {
          await scriptingAdapter.injectRuleIntoTab(tabId, targetUrl, rule);
        }
      })().catch((error: unknown) => {
        logger.warn('background', 'Website rule injection check failed.', error);
      });
    });
  }

  browser.commands.onCommand.addListener((command) => {
    if (command === 'open-palette') {
      void openPaletteFallbackWindow().catch((error: unknown) => {
        logger.error('background', 'Failed to handle open-palette command.', error);
      });
    }
  });

  if (browser.omnibox) {
    browser.omnibox.setDefaultSuggestion({
      description: 'BraveOS: type a query, prefix (yt, gh, wiki, ddg), "home", or "palette"',
    });

    browser.omnibox.onInputChanged.addListener((text, suggest) => {
      void getActiveDefaultProvider()
        .then((providerId) => {
          suggest(buildOmniboxSuggestions(text, providerId));
        })
        .catch((error: unknown) => {
          logger.warn('background', 'Omnibox suggestion error.', error);
        });
    });

    browser.omnibox.onInputEntered.addListener((text, disposition) => {
      void (async () => {
        const providerId = await getActiveDefaultProvider();
        const action = resolveOmniboxInput(text, providerId);

        if (action.kind === 'open-palette') {
          await openPaletteFallbackWindow();
          return;
        }

        const targetUrl =
          action.kind === 'open-home' ? browser.runtime.getURL('/newtab.html') : action.url;

        if (disposition === 'currentTab') {
          await browser.tabs.update({ url: targetUrl });
        } else {
          await browser.tabs.create({ url: targetUrl });
        }
      })().catch((error: unknown) => {
        logger.error('background', 'Failed to execute omnibox input.', error);
      });
    });
  }

  browser.runtime.onMessage.addListener((rawMessage, _sender, sendResponse) => {
    return dispatchRuntimeMessage(
      rawMessage,
      {
        getVersion: () => browser.runtime.getManifest().version,
        openPalette: openPaletteFallbackWindow,
        openNewTab: async () => {
          await browser.tabs.create({ url: browser.runtime.getURL('/newtab.html') });
        },
      },
      sendResponse,
      (scope, err) => {
        logger.error('background', `Async message ${scope} failed.`, err);
      },
    );
  });
});
