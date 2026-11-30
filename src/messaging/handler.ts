import { RuntimeMessageSchema, type RuntimeMessage } from './protocol';

export interface BackgroundActions {
  getVersion: () => string;
  openPalette: () => Promise<void>;
  openNewTab: () => Promise<void>;
}

/**
 * Processes an incoming extension runtime message.
 * Returns `true` when `sendResponse` will be invoked asynchronously.
 */
export function dispatchRuntimeMessage(
  rawMessage: unknown,
  actions: BackgroundActions,
  sendResponse: (response: unknown) => void,
  onAsyncError?: (scope: string, error: unknown) => void,
): boolean {
  const parsed = RuntimeMessageSchema.safeParse(rawMessage);
  if (!parsed.success) {
    sendResponse({ ok: false, error: 'Invalid runtime message payload.' });
    return false;
  }

  const message: RuntimeMessage = parsed.data;
  switch (message.type) {
    case 'PING':
      sendResponse({ ok: true, timestamp: Date.now() });
      return false;

    case 'GET_EXTENSION_STATUS':
      sendResponse({
        ok: true,
        version: actions.getVersion(),
        isExtensionContext: true,
        timestamp: Date.now(),
      });
      return false;

    case 'OPEN_PALETTE':
      void actions
        .openPalette()
        .then(() => {
          sendResponse({ ok: true });
        })
        .catch((err: unknown) => {
          onAsyncError?.('OPEN_PALETTE', err);
          sendResponse({ ok: false, error: 'Failed to open Command Palette.' });
        });
      return true;

    case 'OPEN_NEWTAB':
      void actions
        .openNewTab()
        .then(() => {
          sendResponse({ ok: true });
        })
        .catch((err: unknown) => {
          onAsyncError?.('OPEN_NEWTAB', err);
          sendResponse({ ok: false, error: 'Failed to open New Tab.' });
        });
      return true;
  }
}
