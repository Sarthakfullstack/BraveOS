import type { OptionalCapability, PermissionStatus } from '@/src/types/state';

export interface CapabilityDescriptor {
  capability: OptionalCapability;
  label: string;
  description: string;
  explanation: string;
  category: string;
}

export const OPTIONAL_CAPABILITIES: CapabilityDescriptor[] = [
  {
    capability: 'tabs',
    label: 'Open Tabs',
    description: 'Search open tabs, detect duplicates, and save or restore window sessions.',
    explanation:
      'Allows BraveOS to read your open tab titles and URLs locally so you can search, deduplicate, and save sessions.',
    category: 'Tabs & Sessions',
  },
  {
    capability: 'tabGroups',
    label: 'Tab Groups',
    description: 'Organize related tabs using Brave native tab groups.',
    explanation:
      'Allows BraveOS to organize tabs into native browser tab groups.',
    category: 'Tabs & Sessions',
  },
  {
    capability: 'bookmarks',
    label: 'Bookmarks',
    description: 'Display live bookmarks on BraveOS Home and search them in the Command Palette.',
    explanation:
      'Allows BraveOS to read your browser bookmarks locally for quick access and Command Palette search.',
    category: 'Navigation',
  },
  {
    capability: 'history',
    label: 'Recent History',
    description: 'Power the Recent Activity widget with local browsing history.',
    explanation:
      'Allows BraveOS to read recent local browsing history to display in the Recent Activity widget.',
    category: 'Navigation',
  },
  {
    capability: 'alarms',
    label: 'Background Alarms',
    description: 'Keep Pomodoro focus timers accurate across service worker suspension.',
    explanation:
      'Allows BraveOS to schedule local alarms for focus timer completion.',
    category: 'Productivity',
  },
  {
    capability: 'scripting',
    label: 'Per-Site Styling',
    description: 'Inject user-approved CSS rules strictly on chosen websites.',
    explanation:
      'Allows BraveOS to inject your validated custom CSS rules into sites you explicitly approve.',
    category: 'Customization',
  },
];

interface ChromePermissionsLike {
  contains(permissions: { permissions?: string[]; origins?: string[] }): Promise<boolean>;
  request(permissions: { permissions?: string[]; origins?: string[] }): Promise<boolean>;
  remove?(permissions: { permissions?: string[]; origins?: string[] }): Promise<boolean>;
}

function getChromePermissions(): ChromePermissionsLike | null {
  const g = globalThis as { chrome?: { permissions?: ChromePermissionsLike } };
  return g.chrome?.permissions ?? null;
}

export const permissionService = {
  getDescriptor(capability: OptionalCapability): CapabilityDescriptor | undefined {
    return OPTIONAL_CAPABILITIES.find((item) => item.capability === capability);
  },

  async checkCapability(capability: OptionalCapability): Promise<PermissionStatus> {
    const perms = getChromePermissions();
    if (!perms) {
      return 'unavailable';
    }
    try {
      const granted = await perms.contains({ permissions: [capability] });
      return granted ? 'granted' : 'denied';
    } catch {
      return 'unavailable';
    }
  },

  async checkAllCapabilities(): Promise<Record<OptionalCapability, PermissionStatus>> {
    const entries = await Promise.all(
      OPTIONAL_CAPABILITIES.map(async (item) => {
        const status = await this.checkCapability(item.capability);
        return [item.capability, status] as const;
      }),
    );
    return Object.fromEntries(entries) as Record<OptionalCapability, PermissionStatus>;
  },

  async requestCapability(capability: OptionalCapability): Promise<PermissionStatus> {
    const perms = getChromePermissions();
    if (!perms) {
      return 'unavailable';
    }
    try {
      const granted = await perms.request({ permissions: [capability] });
      return granted ? 'granted' : 'denied';
    } catch {
      return 'unavailable';
    }
  },

  async revokeCapability(capability: OptionalCapability): Promise<PermissionStatus> {
    const perms = getChromePermissions();
    if (!perms?.remove) {
      return 'unavailable';
    }
    try {
      await perms.remove({ permissions: [capability] });
      return await this.checkCapability(capability);
    } catch {
      return await this.checkCapability(capability);
    }
  },

  getDomainOriginPatterns(domain: string): string[] {
    const clean = domain.trim().toLowerCase().replace(/^www\./, '');
    return [`https://${clean}/*`, `https://*.${clean}/*`];
  },

  async checkDomainRuleAccess(domain: string): Promise<PermissionStatus> {
    const perms = getChromePermissions();
    if (!perms) {
      return 'unavailable';
    }
    try {
      const granted = await perms.contains({
        permissions: ['scripting'],
        origins: this.getDomainOriginPatterns(domain),
      });
      return granted ? 'granted' : 'denied';
    } catch {
      return 'unavailable';
    }
  },

  async requestDomainRuleAccess(domain: string): Promise<PermissionStatus> {
    const perms = getChromePermissions();
    if (!perms) {
      return 'unavailable';
    }
    try {
      const granted = await perms.request({
        permissions: ['scripting'],
        origins: this.getDomainOriginPatterns(domain),
      });
      return granted ? 'granted' : 'denied';
    } catch {
      return 'unavailable';
    }
  },

  async revokeDomainOriginAccess(domain: string): Promise<PermissionStatus> {
    const perms = getChromePermissions();
    if (!perms?.remove) {
      return 'unavailable';
    }
    try {
      await perms.remove({
        origins: this.getDomainOriginPatterns(domain),
      });
      return await this.checkDomainRuleAccess(domain);
    } catch {
      return await this.checkDomainRuleAccess(domain);
    }
  },
};
