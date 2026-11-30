type LogLevel = 'debug' | 'info' | 'warn' | 'error';

const PREFIX = '[BraveOS]';

function formatMessage(level: LogLevel, scope: string, message: string): string {
  return `${PREFIX} [${level.toUpperCase()}] [${scope}] ${message}`;
}

export const logger = {
  debug(scope: string, message: string, detail?: unknown): void {
    if (import.meta.env.DEV) {
      if (detail !== undefined) {
        console.debug(formatMessage('debug', scope, message), detail);
      } else {
        console.debug(formatMessage('debug', scope, message));
      }
    }
  },
  info(scope: string, message: string, detail?: unknown): void {
    if (detail !== undefined) {
      console.info(formatMessage('info', scope, message), detail);
    } else {
      console.info(formatMessage('info', scope, message));
    }
  },
  warn(scope: string, message: string, detail?: unknown): void {
    if (detail !== undefined) {
      console.warn(formatMessage('warn', scope, message), detail);
    } else {
      console.warn(formatMessage('warn', scope, message));
    }
  },
  error(scope: string, message: string, detail?: unknown): void {
    if (detail !== undefined) {
      console.error(formatMessage('error', scope, message), detail);
    } else {
      console.error(formatMessage('error', scope, message));
    }
  },
};
