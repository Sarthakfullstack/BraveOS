import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useBraveOSStore } from '@/src/app/store';
import { WebsiteRulesModal } from '@/src/website-rules/WebsiteRulesModal';

describe('WebsiteRulesModal UI', () => {
  const originalChrome = (globalThis as { chrome?: unknown }).chrome;

  afterEach(() => {
    (globalThis as { chrome?: unknown }).chrome = originalChrome;
  });

  it('adds a preset rule, enforces CSS security validation, and requests per-site permission', async () => {
    await useBraveOSStore.getState().hydrate();
    const requestMock = vi.fn().mockResolvedValue(true);
    let granted = false;

    (globalThis as { chrome?: unknown }).chrome = {
      permissions: {
        contains: vi.fn().mockImplementation(async () => granted),
        request: vi.fn().mockImplementation(async (args: unknown) => {
          requestMock(args);
          granted = true;
          return true;
        }),
      },
    };

    render(<WebsiteRulesModal open onClose={vi.fn()} onPermissionsChanged={vi.fn()} />);

    fireEvent.click(screen.getByRole('button', { name: '+ Wikipedia' }));

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Wikipedia (Reader)' })).toBeInTheDocument();
    });

    const cssEditor = screen.getByLabelText('Custom CSS editor');
    fireEvent.change(cssEditor, { target: { value: '@import "https://bad.test/a.css";' } });

    expect(screen.getByRole('alert')).toHaveTextContent('"@import" rules are disallowed');
    expect(screen.getByRole('button', { name: 'Save & Apply CSS' })).toBeDisabled();

    fireEvent.change(cssEditor, { target: { value: 'body { letter-spacing: 0.01em; }' } });
    expect(screen.getByRole('button', { name: 'Save & Apply CSS' })).not.toBeDisabled();

    fireEvent.click(screen.getByRole('button', { name: 'Grant Access' }));
    await waitFor(() => {
      expect(requestMock).toHaveBeenCalledWith({
        permissions: ['scripting'],
        origins: ['https://en.wikipedia.org/*', 'https://*.en.wikipedia.org/*'],
      });
    });
  });
});
