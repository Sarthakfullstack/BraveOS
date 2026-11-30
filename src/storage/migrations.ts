import { logger } from '@/src/shared/logger';
import {
  createDefaultFocusTimerState,
  createDefaultProductivityStats,
} from './defaults';
import { CURRENT_SCHEMA_VERSION } from './schema';

export type MigrationFn = (raw: Record<string, unknown>) => Record<string, unknown>;

/**
 * Registry of sequential migrations keyed by the target version.
 * Example: key `2` upgrades a v1 payload to v2.
 */
const MIGRATIONS: Record<number, MigrationFn> = {
  2: (raw) => ({
    ...raw,
    savedSessions: Array.isArray(raw.savedSessions) ? raw.savedSessions : [],
  }),
  3: (raw) => ({
    ...raw,
    focusTimer:
      raw.focusTimer && typeof raw.focusTimer === 'object'
        ? raw.focusTimer
        : createDefaultFocusTimerState(
            typeof raw.activeProfileId === 'string' ? raw.activeProfileId : 'general',
          ),
    productivityStats:
      raw.productivityStats && typeof raw.productivityStats === 'object'
        ? raw.productivityStats
        : createDefaultProductivityStats(),
  }),
  4: (raw) => ({
    ...raw,
    websiteRules: Array.isArray(raw.websiteRules) ? raw.websiteRules : [],
  }),
};

export function runMigrations(
  raw: unknown,
  migrations: Record<number, MigrationFn>,
  targetVersion: number,
): unknown {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return raw;
  }

  let current: Record<string, unknown> = { ...(raw as Record<string, unknown>) };
  const rawVersion = typeof current.schemaVersion === 'number' ? current.schemaVersion : 1;

  if (rawVersion > targetVersion) {
    logger.warn(
      'storage',
      `Detected newer schemaVersion (${rawVersion}) than supported (${targetVersion}).`,
    );
    return current;
  }

  for (let nextVersion = rawVersion + 1; nextVersion <= targetVersion; nextVersion++) {
    const migrate = migrations[nextVersion];
    if (migrate) {
      logger.info('storage', `Migrating state from v${nextVersion - 1} to v${nextVersion}`);
      current = migrate(current);
      current.schemaVersion = nextVersion;
    }
  }

  return current;
}

export function migrateStatePayload(raw: unknown): unknown {
  return runMigrations(raw, MIGRATIONS, CURRENT_SCHEMA_VERSION);
}
