import { describe, expect, it, vi } from 'vitest';
import { dispatchRuntimeMessage } from '@/src/messaging/handler';

describe('background runtime message dispatcher', () => {
  const baseActions = {
    getVersion: () => '0.1.0',
    openPalette: vi.fn().mockResolvedValue(undefined),
    openNewTab: vi.fn().mockResolvedValue(undefined),
  };

  it('rejects malformed or unknown message payloads synchronously', () => {
    const sendResponse = vi.fn();
    const isAsync = dispatchRuntimeMessage({ type: 'UNKNOWN_OP' }, baseActions, sendResponse);

    expect(isAsync).toBe(false);
    expect(sendResponse).toHaveBeenCalledWith({
      ok: false,
      error: 'Invalid runtime message payload.',
    });
  });

  it('handles PING and GET_EXTENSION_STATUS synchronously', () => {
    const pingRespond = vi.fn();
    expect(dispatchRuntimeMessage({ type: 'PING' }, baseActions, pingRespond)).toBe(false);
    expect(pingRespond).toHaveBeenCalledWith(
      expect.objectContaining({ ok: true, timestamp: expect.any(Number) }),
    );

    const statusRespond = vi.fn();
    expect(
      dispatchRuntimeMessage({ type: 'GET_EXTENSION_STATUS' }, baseActions, statusRespond),
    ).toBe(false);
    expect(statusRespond).toHaveBeenCalledWith(
      expect.objectContaining({
        ok: true,
        version: '0.1.0',
        isExtensionContext: true,
      }),
    );
  });

  it('handles async OPEN_PALETTE and reports errors cleanly without hanging', async () => {
    const okRespond = vi.fn();
    expect(dispatchRuntimeMessage({ type: 'OPEN_PALETTE' }, baseActions, okRespond)).toBe(true);
    await Promise.resolve();
    expect(okRespond).toHaveBeenCalledWith({ ok: true });

    const onError = vi.fn();
    const failRespond = vi.fn();
    const failingActions = {
      ...baseActions,
      openPalette: vi.fn().mockRejectedValue(new Error('Window creation blocked')),
    };

    expect(
      dispatchRuntimeMessage({ type: 'OPEN_PALETTE' }, failingActions, failRespond, onError),
    ).toBe(true);

    await new Promise((r) => setTimeout(r, 0));
    expect(onError).toHaveBeenCalledWith('OPEN_PALETTE', expect.any(Error));
    expect(failRespond).toHaveBeenCalledWith({
      ok: false,
      error: 'Failed to open Command Palette.',
    });
  });
});
