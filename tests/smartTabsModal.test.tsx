import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useBraveOSStore } from '@/src/app/store';
import { SmartTabsModal } from '@/src/tabs/SmartTabsModal';

describe('SmartTabsModal UI', () => {
  const originalChrome = (globalThis as { chrome?: unknown }).chrome;

  afterEach(() => {
    (globalThis as { chrome?: unknown }).chrome = originalChrome;
  });

  it('lists duplicates and closes selected duplicate only after explicit user action', async () => {
    const closeMock = vi.fn().mockResolvedValue(undefined);
    (globalThis as { chrome?: unknown }).chrome = {
      permissions: {
        contains: vi.fn().mockResolvedValue(true),
      },
      tabs: {
        query: vi.fn().mockResolvedValue([
          { id: 101, windowId: 1, title: 'Docs', url: 'https://wxt.dev/guide', active: true },
          { id: 102, windowId: 1, title: 'Docs', url: 'https://wxt.dev/guide', active: false },
        ]),
        remove: closeMock,
      },
    };

    render(
      <SmartTabsModal
        open
        initialView="duplicates"
        capabilityStatuses={{ tabs: 'granted', tabGroups: 'denied' }}
        onRefreshPermissions={vi.fn()}
        onClose={vi.fn()}
      />,
    );

    await waitFor(() => {
      expect(screen.getByText('Close 1 duplicate')).toBeInTheDocument();
    });

    expect(closeMock).not.toHaveBeenCalled();
    fireEvent.click(screen.getByText('Close 1 duplicate'));

    await waitFor(() => {
      expect(closeMock).toHaveBeenCalledWith([102]);
    });
  });

  it('saves a session and shows confirmation dialog when restoring a large session', async () => {
    await useBraveOSStore.getState().hydrate();
    const createWindowMock = vi.fn().mockResolvedValue({ id: 9 });

    (globalThis as { chrome?: unknown }).chrome = {
      permissions: {
        contains: vi.fn().mockResolvedValue(true),
      },
      tabs: {
        query: vi.fn().mockResolvedValue(
          Array.from({ length: 9 }, (_, i) => ({
            id: i + 1,
            windowId: 1,
            title: `Page ${i + 1}`,
            url: `https://example.com/${i + 1}`,
          })),
        ),
      },
      windows: {
        create: createWindowMock,
      },
    };

    render(
      <SmartTabsModal
        open
        initialView="sessions"
        capabilityStatuses={{ tabs: 'granted' }}
        onRefreshPermissions={vi.fn()}
        onClose={vi.fn()}
      />,
    );

    const nameInput = screen.getByLabelText('New session name');
    fireEvent.change(nameInput, { target: { value: 'Large Batch' } });
    fireEvent.click(screen.getByRole('button', { name: /Save Current Window/i }));

    await waitFor(() => {
      expect(screen.getByText('Large Batch')).toBeInTheDocument();
      expect(screen.getByText('9 tabs')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /New window/i }));
    expect(screen.getByRole('alertdialog', { name: 'Confirm session restore' })).toBeInTheDocument();
    expect(createWindowMock).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: /Open 9 tabs/i }));
    await waitFor(() => {
      expect(createWindowMock).toHaveBeenCalledTimes(1);
    });
  });
});
