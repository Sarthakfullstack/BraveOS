import { defineConfig } from 'wxt';

export default defineConfig({
  modules: ['@wxt-dev/module-react'],
  manifest: {
    name: 'BraveOS',
    short_name: 'BraveOS',
    description:
      'Your browser. Reimagined. Independent minimalist dashboard, search router, and command palette.',
    version: '1.0.0',
    permissions: ['storage'],
    optional_permissions: ['tabs', 'tabGroups', 'bookmarks', 'history', 'alarms', 'scripting'],
    optional_host_permissions: ['https://*/*', 'http://*/*'],
    omnibox: {
      keyword: 'bos',
    },
    content_security_policy: {
      extension_pages: "script-src 'self'; object-src 'self';",
    },
    action: {
      default_title: 'BraveOS',
    },
    commands: {
      'open-palette': {
        suggested_key: {
          default: 'Alt+Shift+P',
        },
        description: 'Open the BraveOS Command Palette',
      },
    },
    icons: {
      16: 'icon/16.png',
      32: 'icon/32.png',
      48: 'icon/48.png',
      128: 'icon/128.png',
    },
  },
});
