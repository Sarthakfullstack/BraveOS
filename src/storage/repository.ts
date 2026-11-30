import { logger } from '@/src/shared/logger';
import type { BraveOSState, WorkspaceProfile } from '@/src/types/state';
import { createDefaultSettings, createDefaultState } from './defaults';
import { migrateStatePayload } from './migrations';
import {
  BraveOSBackupSchema,
  BraveOSStateSchema,
  CURRENT_SCHEMA_VERSION,
  type BraveOSBackup,
} from './schema';

export const STORAGE_KEY = 'braveos:state:v1';
export const CORRUPT_BACKUP_KEY = 'braveos:corrupt_backup';

export interface StorageAdapter {
  get<T = unknown>(key: string): Promise<T | null>;
  set<T = unknown>(key: string, value: T): Promise<void>;
  remove(key: string): Promise<void>;
}

interface ChromeStorageAreaLike {
  get(keys: string | string[]): Promise<Record<string, unknown>>;
  set(items: Record<string, unknown>): Promise<void>;
  remove(keys: string | string[]): Promise<void>;
}

function getChromeStorageLocal(): ChromeStorageAreaLike | null {
  const g = globalThis as { chrome?: { storage?: { local?: ChromeStorageAreaLike } } };
  if (g.chrome?.storage?.local) {
    return g.chrome.storage.local;
  }
  return null;
}

export class ChromeStorageAdapter implements StorageAdapter {
  async get<T = unknown>(key: string): Promise<T | null> {
    const local = getChromeStorageLocal();
    if (!local) {
      return null;
    }
    const result = await local.get(key);
    return (result[key] as T | undefined) ?? null;
  }

  async set<T = unknown>(key: string, value: T): Promise<void> {
    const local = getChromeStorageLocal();
    if (!local) {
      return;
    }
    await local.set({ [key]: value });
  }

  async remove(key: string): Promise<void> {
    const local = getChromeStorageLocal();
    if (!local) {
      return;
    }
    await local.remove(key);
  }
}

export class WebLocalStorageAdapter implements StorageAdapter {
  private memory = new Map<string, string>();

  async get<T = unknown>(key: string): Promise<T | null> {
    try {
      const raw =
        typeof window !== 'undefined' && window.localStorage
          ? window.localStorage.getItem(key)
          : (this.memory.get(key) ?? null);
      return raw ? (JSON.parse(raw) as T) : null;
    } catch {
      return null;
    }
  }

  async set<T = unknown>(key: string, value: T): Promise<void> {
    const serialized = JSON.stringify(value);
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(key, serialized);
    } else {
      this.memory.set(key, serialized);
    }
  }

  async remove(key: string): Promise<void> {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.removeItem(key);
    } else {
      this.memory.delete(key);
    }
  }
}

export function createDefaultAdapter(): StorageAdapter {
  return getChromeStorageLocal() ? new ChromeStorageAdapter() : new WebLocalStorageAdapter();
}

export interface LoadStateResult {
  state: BraveOSState;
  recoveredFromCorruption: boolean;
}

export class StorageRepository {
  constructor(private readonly adapter: StorageAdapter = createDefaultAdapter()) {}

  async loadState(): Promise<LoadStateResult> {
    const raw = await this.adapter.get<unknown>(STORAGE_KEY);
    if (raw === null || raw === undefined) {
      const initial = createDefaultState();
      await this.adapter.set(STORAGE_KEY, initial);
      return { state: initial, recoveredFromCorruption: false };
    }

    const migrated = migrateStatePayload(raw);
    const parsed = BraveOSStateSchema.safeParse(migrated);

    if (parsed.success) {
      // Ensure activeProfileId always points to an existing profile
      const hasActive = parsed.data.profiles.some((p) => p.id === parsed.data.activeProfileId);
      if (!hasActive) {
        const fixed: BraveOSState = {
          ...parsed.data,
          activeProfileId: parsed.data.profiles[0]!.id,
        };
        await this.adapter.set(STORAGE_KEY, fixed);
        return { state: fixed, recoveredFromCorruption: false };
      }
      return { state: parsed.data, recoveredFromCorruption: false };
    }

    logger.error('storage', 'Stored state failed validation; preserving backup and recovering.', parsed.error.issues);
    try {
      await this.adapter.set(CORRUPT_BACKUP_KEY, {
        savedAt: Date.now(),
        raw,
        issues: parsed.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`),
      });
    } catch (backupErr) {
      logger.warn('storage', 'Could not persist corrupt payload backup before reset.', backupErr);
    }

    const fallback = createDefaultState();
    await this.adapter.set(STORAGE_KEY, fallback);
    return { state: fallback, recoveredFromCorruption: true };
  }

  async saveState(state: BraveOSState): Promise<BraveOSState> {
    const validated = BraveOSStateSchema.parse({
      ...state,
      schemaVersion: CURRENT_SCHEMA_VERSION,
      updatedAt: Date.now(),
    });
    await this.adapter.set(STORAGE_KEY, validated);
    return validated;
  }

  async resetState(): Promise<BraveOSState> {
    const fresh = createDefaultState();
    await this.adapter.remove(STORAGE_KEY);
    await this.adapter.set(STORAGE_KEY, fresh);
    return fresh;
  }

  buildBackup(
    state: BraveOSState,
    options: {
      includeSettings: boolean;
      includeProfiles: boolean;
      includeTasksAndNotes: boolean;
      includeSessions?: boolean;
      includeWebsiteRules?: boolean;
    },
  ): BraveOSBackup {
    const includeSessions = Boolean(options.includeSessions);
    const includeWebsiteRules = Boolean(options.includeWebsiteRules);
    const profilesToExport: WorkspaceProfile[] | undefined = options.includeProfiles
      ? state.profiles.map((profile) =>
          options.includeTasksAndNotes
            ? profile
            : {
                ...profile,
                tasks: [],
                notes: '',
              },
        )
      : undefined;

    return {
      product: 'BraveOS',
      exportedAt: Date.now(),
      schemaVersion: CURRENT_SCHEMA_VERSION,
      includes: {
        settings: options.includeSettings,
        profiles: options.includeProfiles,
        tasksAndNotes: options.includeTasksAndNotes,
        sessions: includeSessions,
        websiteRules: includeWebsiteRules,
      },
      payload: {
        settings: options.includeSettings ? state.settings : undefined,
        activeProfileId: options.includeProfiles ? state.activeProfileId : undefined,
        profiles: profilesToExport,
        savedSessions: includeSessions ? state.savedSessions : undefined,
        websiteRules: includeWebsiteRules ? state.websiteRules : undefined,
      },
    };
  }

  parseAndMergeBackup(rawJson: string, currentState: BraveOSState): BraveOSState {
    const parsedJson: unknown = JSON.parse(rawJson);
    const result = BraveOSBackupSchema.safeParse(parsedJson);
    if (!result.success) {
      throw new Error(
        `Invalid BraveOS backup format: ${result.error.issues[0]?.message ?? 'schema mismatch'}`,
      );
    }

    const backup = result.data;
    const nextSettings =
      backup.includes.settings && backup.payload.settings
        ? backup.payload.settings
        : currentState.settings ?? createDefaultSettings();

    const nextProfiles =
      backup.includes.profiles && backup.payload.profiles
        ? backup.payload.profiles
        : currentState.profiles;

    const candidateActiveId =
      backup.includes.profiles && backup.payload.activeProfileId
        ? backup.payload.activeProfileId
        : currentState.activeProfileId;

    const resolvedActiveId = nextProfiles.some((p) => p.id === candidateActiveId)
      ? candidateActiveId
      : nextProfiles[0]!.id;

    const nextSessions =
      backup.includes.sessions && backup.payload.savedSessions
        ? backup.payload.savedSessions
        : currentState.savedSessions;

    const nextWebsiteRules =
      backup.includes.websiteRules && backup.payload.websiteRules
        ? backup.payload.websiteRules
        : currentState.websiteRules;

    return {
      ...currentState,
      schemaVersion: CURRENT_SCHEMA_VERSION,
      settings: nextSettings,
      profiles: nextProfiles,
      activeProfileId: resolvedActiveId,
      savedSessions: nextSessions,
      websiteRules: nextWebsiteRules,
      updatedAt: Date.now(),
    };
  }
}

export const storageRepository = new StorageRepository();

export function subscribeStorageStateChanges(
  onChanged: (nextState: BraveOSState) => void,
): () => void {
  const g = globalThis as {
    chrome?: {
      storage?: {
        onChanged?: {
          addListener: (
            cb: (changes: Record<string, { newValue?: unknown }>, areaName: string) => void,
          ) => void;
          removeListener: (
            cb: (changes: Record<string, { newValue?: unknown }>, areaName: string) => void,
          ) => void;
        };
      };
    };
  };

  const onChangedApi = g.chrome?.storage?.onChanged;
  if (!onChangedApi) {
    return () => {};
  }

  const listener = (changes: Record<string, { newValue?: unknown }>, areaName: string) => {
    if (areaName !== 'local') return;
    const entry = changes[STORAGE_KEY];
    if (!entry || entry.newValue === undefined) return;
    const parsed = BraveOSStateSchema.safeParse(migrateStatePayload(entry.newValue));
    if (parsed.success) {
      onChanged(parsed.data);
    }
  };

  onChangedApi.addListener(listener);
  return () => onChangedApi.removeListener(listener);
}
