import { getLocalDateKey } from '@/src/storage/defaults';
import type {
  BraveOSState,
  FocusPhase,
  FocusTimerState,
  ProductivityStats,
  WorkspaceProfile,
} from '@/src/types/state';

export function getDurationSecondsForPhase(
  phase: FocusPhase,
  profile: WorkspaceProfile,
): number {
  if (phase === 'shortBreak') return profile.shortBreakMinutes * 60;
  if (phase === 'longBreak') return profile.longBreakMinutes * 60;
  return profile.focusMinutes * 60;
}

export function computeRemainingSeconds(timer: FocusTimerState, nowMs = Date.now()): number {
  if (timer.status === 'running' && timer.endTimestamp !== null) {
    return Math.max(0, Math.ceil((timer.endTimestamp - nowMs) / 1000));
  }
  return Math.max(0, timer.remainingSeconds);
}

export function getNextFocusPhase(
  completedPhase: FocusPhase,
  completedFocusSessions: number,
  longBreakInterval: number,
): FocusPhase {
  if (completedPhase !== 'focus') {
    return 'focus';
  }
  const safeInterval = Math.max(1, longBreakInterval);
  return completedFocusSessions > 0 && completedFocusSessions % safeInterval === 0
    ? 'longBreak'
    : 'shortBreak';
}

export function startFocusTimer(
  timer: FocusTimerState,
  profile: WorkspaceProfile,
  nowMs = Date.now(),
): FocusTimerState {
  const baseSeconds =
    timer.status === 'paused' && timer.remainingSeconds > 0
      ? timer.remainingSeconds
      : timer.status === 'idle' && timer.remainingSeconds > 0
        ? timer.remainingSeconds
        : getDurationSecondsForPhase(timer.phase, profile);

  return {
    ...timer,
    profileId: profile.id,
    status: 'running',
    endTimestamp: nowMs + baseSeconds * 1000,
    remainingSeconds: baseSeconds,
  };
}

export function pauseFocusTimer(
  timer: FocusTimerState,
  nowMs = Date.now(),
): FocusTimerState {
  if (timer.status !== 'running') {
    return timer;
  }
  const remaining = computeRemainingSeconds(timer, nowMs);
  return {
    ...timer,
    status: 'paused',
    endTimestamp: null,
    remainingSeconds: remaining,
  };
}

export function resetFocusTimer(
  timer: FocusTimerState,
  phase: FocusPhase,
  profile: WorkspaceProfile,
): FocusTimerState {
  return {
    ...timer,
    phase,
    profileId: profile.id,
    status: 'idle',
    endTimestamp: null,
    remainingSeconds: getDurationSecondsForPhase(phase, profile),
  };
}

export function normalizeStatsForDate(
  stats: ProductivityStats,
  nowMs = Date.now(),
): ProductivityStats {
  const today = getLocalDateKey(new Date(nowMs));
  if (stats.lastActiveDate === today) {
    return stats;
  }
  return {
    ...stats,
    completedBlocksToday: 0,
    lastActiveDate: today,
  };
}

export function completeFocusBlock(
  state: BraveOSState,
  nowMs = Date.now(),
): BraveOSState {
  const timer = state.focusTimer;
  const profile =
    state.profiles.find((p) => p.id === timer.profileId) ??
    state.profiles.find((p) => p.id === state.activeProfileId) ??
    state.profiles[0]!;

  const normalizedStats = normalizeStatsForDate(state.productivityStats, nowMs);
  const isFocusBlock = timer.phase === 'focus';

  const nextFocusSessions = isFocusBlock
    ? timer.completedFocusSessions + 1
    : timer.completedFocusSessions;

  const nextStats: ProductivityStats = isFocusBlock
    ? {
        ...normalizedStats,
        completedBlocksToday: normalizedStats.completedBlocksToday + 1,
        completedBlocksTotal: normalizedStats.completedBlocksTotal + 1,
        focusMinutesTotal: normalizedStats.focusMinutesTotal + profile.focusMinutes,
      }
    : normalizedStats;

  return {
    ...state,
    focusTimer: {
      ...timer,
      status: 'completed',
      endTimestamp: null,
      remainingSeconds: 0,
      completedFocusSessions: nextFocusSessions,
      lastCompletedAt: nowMs,
    },
    productivityStats: nextStats,
  };
}

export function reconcileTimerState(
  state: BraveOSState,
  nowMs = Date.now(),
): { state: BraveOSState; changed: boolean } {
  const normalizedStats = normalizeStatsForDate(state.productivityStats, nowMs);
  const statsChanged = normalizedStats !== state.productivityStats;

  if (
    state.focusTimer.status === 'running' &&
    state.focusTimer.endTimestamp !== null &&
    nowMs >= state.focusTimer.endTimestamp
  ) {
    const completed = completeFocusBlock(
      { ...state, productivityStats: normalizedStats },
      state.focusTimer.endTimestamp,
    );
    return { state: completed, changed: true };
  }

  if (statsChanged) {
    return {
      state: { ...state, productivityStats: normalizedStats },
      changed: true,
    };
  }

  return { state, changed: false };
}
