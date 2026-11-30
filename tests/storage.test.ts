import { describe, expect, it } from 'vitest';
import { createDefaultState } from '@/src/storage/defaults';
import { runMigrations } from '@/src/storage/migrations';
import {
  CORRUPT_BACKUP_KEY,
  STORAGE_KEY,
  StorageRepository,
  type StorageAdapter,
} from '@/src/storage/repository';

class MemoryAdapter implements StorageAdapter {
  public store = new Map<string, unknown>();
  public failKeys = new Set<string>();

  async get<T = unknown>(key: string): Promise<T | null> {
    return (this.store.get(key) as T | undefined) ?? null;
  }

  async set<T = unknown>(key: string, value: T): Promise<void> {
    if (this.failKeys.has(key)) {
      throw new Error(`Simulated storage write failure for ${key}`);
    }
    this.store.set(key, value);
  }

  async remove(key: string): Promise<void> {
    this.store.delete(key);
  }
}

describe('StorageRepository & migrations', () => {
  it('initializes clean defaults when storage is empty', async () => {
    const repo = new StorageRepository(new MemoryAdapter());
    const result = await repo.loadState();

    expect(result.recoveredFromCorruption).toBe(false);
    expect(result.state.schemaVersion).toBe(4);
    expect(result.state.savedSessions).toEqual([]);
    expect(result.state.profiles.map((p) => p.name)).toEqual([
      'General',
      'Study',
      'Gaming',
      'Development',
    ]);
    expect(result.state.settings.theme).toBe('dark');
  });

  it('persists and reloads theme, settings, workspace selection, and widget layout', async () => {
    const adapter = new MemoryAdapter();
    const repo = new StorageRepository(adapter);
    const { state } = await repo.loadState();

    const updatedWidgets = state.profiles[0]!.widgets.map((w) =>
      w.id === 'notes' ? { ...w, enabled: false, size: 'wide' as const } : w,
    );

    await repo.saveState({
      ...state,
      activeProfileId: 'study',
      settings: { ...state.settings, theme: 'light', userName: 'Ada', use24HourClock: true },
      profiles: state.profiles.map((p, idx) => (idx === 0 ? { ...p, widgets: updatedWidgets } : p)),
    });

    const reloaded = await repo.loadState();
    expect(reloaded.state.settings.theme).toBe('light');
    expect(reloaded.state.settings.userName).toBe('Ada');
    expect(reloaded.state.settings.use24HourClock).toBe(true);
    expect(reloaded.state.activeProfileId).toBe('study');
    expect(reloaded.state.profiles[0]!.widgets.find((w) => w.id === 'notes')).toMatchObject({
      enabled: false,
      size: 'wide',
    });
  });

  it('preserves corrupt payload, recovers cleanly, and does not loop on subsequent loads', async () => {
    const adapter = new MemoryAdapter();
    adapter.store.set(STORAGE_KEY, { invalid: true, profiles: [] });

    const repo = new StorageRepository(adapter);
    const first = await repo.loadState();

    expect(first.recoveredFromCorruption).toBe(true);
    expect(first.state.profiles.length).toBeGreaterThanOrEqual(4);
    expect(adapter.store.has(CORRUPT_BACKUP_KEY)).toBe(true);

    // Second load must succeed cleanly without re-triggering corruption recovery
    const second = await repo.loadState();
    expect(second.recoveredFromCorruption).toBe(false);
    expect(second.state.schemaVersion).toBe(4);
  });

  it('migrates persisted v1 state cleanly to v4 with savedSessions, focusTimer, productivityStats, and websiteRules', async () => {
    const adapter = new MemoryAdapter();
    const v1State = createDefaultState() as unknown as Record<string, unknown>;
    v1State.schemaVersion = 1;
    delete v1State.savedSessions;
    delete v1State.focusTimer;
    delete v1State.productivityStats;
    delete v1State.websiteRules;
    adapter.store.set(STORAGE_KEY, v1State);

    const repo = new StorageRepository(adapter);
    const loaded = await repo.loadState();

    expect(loaded.recoveredFromCorruption).toBe(false);
    expect(loaded.state.schemaVersion).toBe(4);
    expect(loaded.state.savedSessions).toEqual([]);
    expect(loaded.state.focusTimer.status).toBe('idle');
    expect(loaded.state.productivityStats.completedBlocksTotal).toBe(0);
    expect(loaded.state.websiteRules).toEqual([]);
  });

  it('still recovers clean defaults even if writing the corrupt backup key fails', async () => {
    const adapter = new MemoryAdapter();
    adapter.store.set(STORAGE_KEY, { broken: 'yes' });
    adapter.failKeys.add(CORRUPT_BACKUP_KEY);

    const repo = new StorageRepository(adapter);
    const recovered = await repo.loadState();

    expect(recovered.recoveredFromCorruption).toBe(true);
    const nextLoad = await repo.loadState();
    expect(nextLoad.recoveredFromCorruption).toBe(false);
  });

  it('runs sequential migrations cleanly and leaves newer versions untouched', () => {
    const migrated = runMigrations(
      { schemaVersion: 1, label: 'v1' },
      {
        2: (raw) => ({ ...raw, addedInV2: true }),
        3: (raw) => ({ ...raw, addedInV3: 'ok' }),
      },
      3,
    ) as Record<string, unknown>;

    expect(migrated.schemaVersion).toBe(3);
    expect(migrated.addedInV2).toBe(true);
    expect(migrated.addedInV3).toBe('ok');

    const newer = runMigrations(
      { schemaVersion: 99, futureField: true },
      { 2: (raw) => ({ ...raw, shouldNotRun: true }) },
      3,
    ) as Record<string, unknown>;

    expect(newer.schemaVersion).toBe(99);
    expect(newer.shouldNotRun).toBeUndefined();
  });

  it('validates selective backups and rejects malformed JSON imports', () => {
    const repo = new StorageRepository(new MemoryAdapter());
    const current = createDefaultState();

    const backup = repo.buildBackup(current, {
      includeSettings: true,
      includeProfiles: true,
      includeTasksAndNotes: false,
    });

    expect(backup.payload.profiles?.[0]?.tasks).toEqual([]);
    expect(backup.payload.profiles?.[0]?.notes).toBe('');

    const merged = repo.parseAndMergeBackup(JSON.stringify(backup), current);
    expect(merged.settings.theme).toBe('dark');

    expect(() => repo.parseAndMergeBackup('not-json', current)).toThrow();
    expect(() =>
      repo.parseAndMergeBackup(JSON.stringify({ product: 'OtherExt', payload: {} }), current),
    ).toThrow(/Invalid BraveOS backup format/i);
  });
});
