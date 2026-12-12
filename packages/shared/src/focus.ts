import { ActiveFocusTimer, FocusSession } from './types';

export interface FocusPreset {
  id: string;
  label: string;
  focusMinutes: number;
  breakMinutes: number;
  hint: string;
}

export const FOCUS_PRESETS: FocusPreset[] = [
  {
    id: 'starter-15',
    label: '15m Starter',
    focusMinutes: 15,
    breakMinutes: 5,
    hint: 'Low-friction entry to break task paralysis',
  },
  {
    id: 'classic-25',
    label: '25 / 5',
    focusMinutes: 25,
    breakMinutes: 5,
    hint: 'Classic study sprint with quick breather',
  },
  {
    id: 'deep-45',
    label: '45 / 10',
    focusMinutes: 45,
    breakMinutes: 10,
    hint: 'Longer block for essays, coding, or problem sets',
  },
];

export function createDefaultFocusTimer(): ActiveFocusTimer {
  return {
    phase: 'idle',
    intention: '',
    subSteps: [],
    focusMinutes: 25,
    breakMinutes: 5,
    targetEndsAt: null,
    remainingSeconds: 25 * 60,
    isPaused: false,
    accumulatedFocusMinutes: 25,
    linkedHabitId: null,
    allowYoutube: false,
    ambientSound: 'none',
    ambientVolume: 0.35,
  };
}

export function computeFocusRemainingSeconds(
  timer: ActiveFocusTimer,
  now: Date = new Date()
): number {
  if (timer.phase === 'idle') {
    return Math.max(60, timer.focusMinutes * 60);
  }
  if (timer.phase === 'awaiting_break' || timer.phase === 'break_done') {
    return 0;
  }
  if (timer.isPaused || !timer.targetEndsAt) {
    return Math.max(0, Math.round(timer.remainingSeconds));
  }
  const endMs = new Date(timer.targetEndsAt).getTime();
  if (Number.isNaN(endMs)) {
    return Math.max(0, Math.round(timer.remainingSeconds));
  }
  return Math.max(0, Math.ceil((endMs - now.getTime()) / 1000));
}

export function computeFocusXp(durationMinutes: number): number {
  return Math.max(10, Math.round(Math.max(1, durationMinutes) * 1.2));
}

export function getTodayFocusSummary(
  sessions: FocusSession[],
  dateKey: string
): { totalMinutes: number; sessionCount: number } {
  let totalMinutes = 0;
  let sessionCount = 0;
  for (const s of sessions) {
    if (s.dateKey === dateKey) {
      totalMinutes += s.durationMinutes;
      sessionCount += 1;
    }
  }
  return { totalMinutes, sessionCount };
}
