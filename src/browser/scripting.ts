import { permissionService } from '@/src/permissions/service';
import { logger } from '@/src/shared/logger';
import { compileWebsiteRuleCss } from '@/src/website-rules/cssBuilder';
import { isCustomizableUrl } from '@/src/website-rules/validator';
import type { WebsiteRule } from '@/src/types/state';

interface ChromeScriptingApiLike {
  insertCSS(injection: { target: { tabId: number }; css: string }): Promise<void>;
  removeCSS(injection: { target: { tabId: number }; css: string }): Promise<void>;
}

interface ChromeTabsQueryLike {
  query(queryInfo: { url?: string | string[] }): Promise<Array<{ id?: number; url?: string }>>;
}

function getChromeScriptingApis(): {
  scripting?: ChromeScriptingApiLike;
  tabs?: ChromeTabsQueryLike;
} {
  return (globalThis as {
    chrome?: {
      scripting?: ChromeScriptingApiLike;
      tabs?: ChromeTabsQueryLike;
    };
  }).chrome ?? {};
}

export const scriptingAdapter = {
  async injectRuleIntoTab(
    tabId: number,
    tabUrl: string,
    rule: WebsiteRule,
    previousCss?: string,
  ): Promise<boolean> {
    if (!isCustomizableUrl(tabUrl)) {
      return false;
    }

    const access = await permissionService.checkDomainRuleAccess(rule.domain);
    if (access !== 'granted') {
      return false;
    }

    const { scripting } = getChromeScriptingApis();
    if (!scripting?.insertCSS) {
      return false;
    }

    const css = compileWebsiteRuleCss(rule);

    try {
      if (previousCss && scripting.removeCSS) {
        try {
          await scripting.removeCSS({ target: { tabId }, css: previousCss });
        } catch {
          // Ignore if previousCss was not present on this tab
        }
      }

      if (!css || !rule.enabled) {
        return true;
      }

      await scripting.insertCSS({ target: { tabId }, css });
      return true;
    } catch (error) {
      logger.warn('scriptingAdapter', `Failed to apply CSS on tab ${tabId}`, error);
      return false;
    }
  },

  async removeCssFromTab(
    tabId: number,
    domain: string,
    css: string,
  ): Promise<boolean> {
    if (!css.trim()) return true;
    const access = await permissionService.checkDomainRuleAccess(domain);
    if (access !== 'granted') {
      return false;
    }

    const { scripting } = getChromeScriptingApis();
    if (!scripting?.removeCSS) {
      return false;
    }

    try {
      await scripting.removeCSS({ target: { tabId }, css });
      return true;
    } catch {
      return false;
    }
  },

  async syncRuleAcrossMatchingTabs(
    rule: WebsiteRule,
    previousCss?: string,
  ): Promise<number> {
    const access = await permissionService.checkDomainRuleAccess(rule.domain);
    if (access !== 'granted') {
      return 0;
    }

    const { tabs } = getChromeScriptingApis();
    if (!tabs?.query) {
      return 0;
    }

    try {
      const patterns = permissionService.getDomainOriginPatterns(rule.domain);
      const matchingTabs = await tabs.query({ url: patterns });
      let updatedCount = 0;

      for (const tab of matchingTabs) {
        if (typeof tab.id !== 'number' || !tab.url) continue;
        const ok = rule.enabled
          ? await this.injectRuleIntoTab(tab.id, tab.url, rule, previousCss)
          : await this.removeCssFromTab(tab.id, rule.domain, previousCss ?? compileWebsiteRuleCss({ ...rule, enabled: true }));
        if (ok) updatedCount += 1;
      }
      return updatedCount;
    } catch (error) {
      logger.warn('scriptingAdapter', `Failed to sync rule for ${rule.domain}`, error);
      return 0;
    }
  },
};
