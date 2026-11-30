import { afterEach, describe, expect, it, vi } from 'vitest';
import { alarmsAdapter, FOCUS_ALARM_NAME } from '@/src/browser/alarms';
import {
  completeFocusBlock,
  computeRemainingSeconds,
  getNextFocusPhase,
  pauseFocusTimer,
  reconcileTimerState,
  resetFocusTimer,
  startFocusTimer,
} from '@/src/productivity/timer';
import { createDefaultState } from '@/src/storage/defaults';

describe('Focus timer engine & alarms adapter', () => {
  const originalChrome = (globalThis as { chrome?: unknown }).chrome;

  afterEach(() => {
    (globalThis as { chrome?: unknown }).chrome = originalChrome;
  });

  it('calculates remaining seconds from persisted timestamps across start, pause, and reset', () => {
    const state = createDefaultState();
    const profile = state.profiles[0]!; // 25m focus
    const t0 = 1_700_000_000_000;

    const running = startFocusTimer(state.focusTimer, profile, t0);
    expect(running.status).toBe('running');
    expect(running.endTimestamp).toBe(t0 + 25 * 60 * 1000);
    expect(computeRemainingSeconds(running, t0 + 10_000)).toBe(25 * 60 - 10);

    const paused = pauseFocusTimer(running, t0 + 60_000);
    expect(paused.status).toBe('paused');
    expect(paused.endTimestamp).toBeNull();
    expect(paused.remainingSeconds).toBe(24 * 60);

    const reset = resetFocusTimer(paused, 'shortBreak', profile);
    expect(reset.status).toBe('idle');
    expect(reset.remainingSeconds).toBe(profile.shortBreakMinutes * 60);
  });

  it('reconciles an expired running timer cleanly upon reload after tab closure', () => {
    const state = createDefaultState();
    const profile = state.profiles[0]!;
    const t0 = 1_700_000_000_000;

    const running = startFocusTimer(state.focusTimer, profile, t0);
    const expiredCheck = reconcileTimerState(
      { ...state, focusTimer: running },
      t0 + 26 * 60 * 1000,
    );

    expect(expiredCheck.changed).toBe(true);
    expect(expiredCheck.state.focusTimer.status).toBe('completed');
    expect(expiredCheck.state.focusTimer.completedFocusSessions).toBe(1);
    expect(expiredCheck.state.productivityStats.completedBlocksToday).toBe(1);
    expect(expiredCheck.state.productivityStats.focusMinutesTotal).toBe(profile.focusMinutes);
  });

  it('selects shortBreak vs longBreak accurately based on longBreakInterval', () => {
    expect(getNextFocusPhase('focus', 1, 4)).toBe('shortBreak');
    expect(getNextFocusPhase('focus', 4, 4)).toBe('longBreak');
    expect(getNextFocusPhase('shortBreak', 1, 4)).toBe('focus');

    const completed = completeFocusBlock(createDefaultState(), Date.now());
    expect(completed.focusTimer.status).toBe('completed');
  });

  it('schedules and clears chrome.alarms only when alarms permission is granted', async () => {
    const createMock = vi.fn();
    const clearMock = vi.fn();

    (globalThis as { chrome?: unknown }).chrome = {
      permissions: {
        contains: vi.fn().mockResolvedValue(false),
      },
      alarms: {
        create: createMock,
        clear: clearMock,
      },
    };

    expect(await alarmsAdapter.scheduleFocusAlarm(Date.now() + 60_000)).toBe(false);
    expect(createMock).not.toHaveBeenCalled();

    (globalThis as { chrome?: unknown }).chrome = {
      permissions: {
        contains: vi.fn().mockResolvedValue(true),
      },
      alarms: {
        create: createMock,
        clear: clearMock,
      },
    };

    const target = Date.now() + 60_000;
    expect(await alarmsAdapter.scheduleFocusAlarm(target)).toBe(true);
    expect(createMock).toHaveBeenCalledWith(FOCUS_ALARM_NAME, { when: target });

    await alarmsAdapter.clearFocusAlarm();
    expect(clearMock).toHaveBeenCalledWith(FOCUS_ALARM_NAME);
  });
});
