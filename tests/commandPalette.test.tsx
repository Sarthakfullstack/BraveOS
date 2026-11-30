import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CommandPaletteModal } from '@/src/command-palette/CommandPaletteModal';
import { createCommandRegistry } from '@/src/command-palette/registry';
import type { CommandDefinition } from '@/src/command-palette/types';
import { createPresetProfiles } from '@/src/storage/defaults';

describe('CommandPaletteModal & Registry (Phase 2)', () => {
  const originalChrome = (globalThis as { chrome?: unknown }).chrome;

  afterEach(() => {
    (globalThis as { chrome?: unknown }).chrome = originalChrome;
  });

  const makeCommands = (onRun: (id: string) => void): CommandDefinition[] => [
    {
      id: 'theme:toggle',
      title: 'Cycle theme',
      description: 'Switch between Dark, Light, and System themes.',
      category: 'Themes',
      keywords: ['dark', 'light'],
      execute: () => onRun('theme:toggle'),
    },
    {
      id: 'app:open-settings',
      title: 'Open settings',
      description: 'Open BraveOS settings.',
      category: 'Settings',
      keywords: ['preferences'],
      execute: () => onRun('app:open-settings'),
    },
    {
      id: 'tabs:find-open-tab',
      title: 'Find open tab',
      description: 'Search across open tabs.',
      category: 'Tabs',
      keywords: ['tab'],
      requiredCapability: 'tabs',
      keepsPaletteOpen: true,
      execute: () => onRun('tabs:find-open-tab'),
    },
  ];

  it('registers commands across all Phase 2 categories', () => {
    const commands = createCommandRegistry({
      profiles: createPresetProfiles(),
      activeProfileId: 'general',
      openLinksInNewTab: false,
      use24HourClock: false,
      showSeconds: false,
      compactDensity: false,
      focusRemindersEnabled: true,
      switchProfile: vi.fn(),
      setTheme: vi.fn(),
      cycleTheme: vi.fn(),
      toggle24HourClock: vi.fn(),
      toggleSeconds: vi.fn(),
      toggleCompactDensity: vi.fn(),
      toggleFocusReminders: vi.fn(),
      restoreDefaultLayout: vi.fn(),
      clearSearchHistory: vi.fn(),
      openSettings: vi.fn(),
      openWidgetCustomizer: vi.fn(),
      openProfileManager: vi.fn(),
    });

    const categories = new Set(commands.map((c) => c.category));
    expect(categories).toEqual(
      new Set([
        'Navigation',
        'Themes',
        'Search',
        'Tabs',
        'Bookmarks',
        'Sessions',
        'Workspaces',
        'Dashboard',
        'Focus',
        'Productivity',
        'Settings',
      ]),
    );
  });

  it('filters commands, highlights match, and executes via keyboard', async () => {
    const executed: string[] = [];
    const onClose = vi.fn();

    render(
      <CommandPaletteModal
        open
        onClose={onClose}
        commands={makeCommands((id) => executed.push(id))}
        recentCommandIds={[]}
        capabilityStatuses={{ tabs: 'denied' }}
        onExecuteCommand={vi.fn()}
      />,
    );

    const input = screen.getByLabelText('Command palette search');
    fireEvent.change(input, { target: { value: 'settings' } });

    expect(screen.getByText('Open BraveOS settings.')).toBeInTheDocument();
    expect(screen.queryByText('Cycle theme')).not.toBeInTheDocument();

    fireEvent.keyDown(input, { key: 'Enter' });
    await waitFor(() => {
      expect(executed).toEqual(['app:open-settings']);
      expect(onClose).toHaveBeenCalledTimes(1);
    });
  });

  it('shows permission prompt banner for permission-gated command and grants on confirmation', async () => {
    const executed: string[] = [];
    const requestMock = vi.fn().mockResolvedValue(true);
    const onRefresh = vi.fn();

    (globalThis as { chrome?: unknown }).chrome = {
      permissions: {
        contains: vi.fn().mockResolvedValue(false),
        request: requestMock,
      },
    };

    render(
      <CommandPaletteModal
        open
        onClose={vi.fn()}
        commands={makeCommands((id) => executed.push(id))}
        recentCommandIds={[]}
        capabilityStatuses={{ tabs: 'denied' }}
        onRefreshPermissions={onRefresh}
        onExecuteCommand={vi.fn()}
      />,
    );

    expect(screen.getByText('Permission')).toBeInTheDocument();

    fireEvent.click(screen.getByText('Find open tab'));
    expect(screen.getByText(/Open Tabs permission required/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Grant Access' }));
    await waitFor(() => {
      expect(requestMock).toHaveBeenCalledWith({ permissions: ['tabs'] });
      expect(onRefresh).toHaveBeenCalledTimes(1);
      expect(executed).toEqual(['tabs:find-open-tab']);
    });
  });

  it('searches and focuses live open tabs when tabs permission is granted', async () => {
    const focusUpdate = vi.fn().mockResolvedValue({});
    (globalThis as { chrome?: unknown }).chrome = {
      permissions: {
        contains: vi.fn().mockResolvedValue(true),
      },
      tabs: {
        query: vi.fn().mockResolvedValue([
          { id: 42, windowId: 1, title: 'MDN Web Docs', url: 'https://developer.mozilla.org/', active: false },
          { id: 43, windowId: 1, title: 'GitHub', url: 'https://github.com/', active: true },
        ]),
        update: focusUpdate,
      },
      windows: {
        update: vi.fn().mockResolvedValue({}),
      },
    };

    const onClose = vi.fn();
    render(
      <CommandPaletteModal
        open
        mode="tabs"
        onClose={onClose}
        commands={makeCommands(() => {})}
        recentCommandIds={[]}
        capabilityStatuses={{ tabs: 'granted' }}
        onExecuteCommand={vi.fn()}
      />,
    );

    await waitFor(() => {
      expect(screen.getByText('MDN Web Docs')).toBeInTheDocument();
    });

    const input = screen.getByLabelText('Command palette search');
    fireEvent.change(input, { target: { value: 'MDN' } });
    expect(screen.queryByText('GitHub')).not.toBeInTheDocument();

    fireEvent.keyDown(input, { key: 'Enter' });
    await waitFor(() => {
      expect(focusUpdate).toHaveBeenCalledWith(42, { active: true });
      expect(onClose).toHaveBeenCalled();
    });
  });

  it('navigates results with ArrowDown/ArrowUp and closes on Escape', async () => {
    const executed: string[] = [];
    const onClose = vi.fn();

    render(
      <CommandPaletteModal
        open
        onClose={onClose}
        commands={makeCommands((id) => executed.push(id))}
        recentCommandIds={[]}
        capabilityStatuses={{ tabs: 'denied' }}
        onExecuteCommand={vi.fn()}
      />,
    );

    const input = screen.getByLabelText('Command palette search');
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    fireEvent.keyDown(input, { key: 'Enter' });

    await waitFor(() => {
      expect(executed).toEqual(['app:open-settings']);
    });

    fireEvent.keyDown(input, { key: 'Escape' });
    expect(onClose).toHaveBeenCalled();
  });
});
