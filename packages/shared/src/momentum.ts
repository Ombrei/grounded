import {
  addDaysToDateKey,
  getLocalDateKey,
  getWeeklyProgress,
  isHabitDueOnDate,
} from './schedule';
import { CompletionLevel, Habit, HabitLog, HabitMomentum, LevelInfo } from './types';

const LEVEL_WEIGHTS: Record<CompletionLevel, number> = {
  minimum: 0.8,
  standard: 1.0,
  bonus: 1.15,
  slipped: 0,
};

const LEVEL_THRESHOLDS = [0, 80, 200, 360, 560, 820, 1140, 1520, 2000];
const LEVEL_TITLES = [
  'Grounded Spark',
  'Steady Anchor',
  'Gentle Rhythm',
  'Quiet Momentum',
  'Resilient Flow',
  'Deep Focus',
  'Calm Architect',
  'North Star',
  'Unshakeable',
];

export function computeXpForLog(level: CompletionLevel, lowBatteryMode: boolean): number {
  const base =
    level === 'bonus'
      ? 30
      : level === 'standard'
        ? 20
        : level === 'minimum'
          ? 14
          : 5; // Even honest slip logging earns small reflection XP (anti-shame)
  if (lowBatteryMode && level === 'minimum') {
    return base + 4;
  }
  return base;
}

export function getLevelInfo(xp: number): LevelInfo {
  const safeXp = Math.max(0, Math.floor(xp));
  let idx = 0;
  for (let i = LEVEL_THRESHOLDS.length - 1; i >= 0; i--) {
    if (safeXp >= LEVEL_THRESHOLDS[i]) {
      idx = i;
      break;
    }
  }
  const currentThreshold = LEVEL_THRESHOLDS[idx];
  const nextThreshold =
    idx + 1 < LEVEL_THRESHOLDS.length
      ? LEVEL_THRESHOLDS[idx + 1]
      : currentThreshold + 500;
  const span = Math.max(1, nextThreshold - currentThreshold);
  const progressPct = Math.min(
    100,
    Math.max(0, Math.round(((safeXp - currentThreshold) / span) * 100))
  );

  return {
    level: idx + 1,
    currentLevelXp: safeXp - currentThreshold,
    nextLevelXp: nextThreshold - currentThreshold,
    progressPct,
    title: LEVEL_TITLES[idx] || 'Grounded',
  };
}

/**
 * Computes anti-shame rolling 14-day momentum (0-100%) and banked Grace Shields.
 * Missing a single day never zeroes out progress; banked Grace Shields absorb occasional misses.
 */
export function computeHabitMomentum(
  habit: Habit,
  logs: HabitLog[],
  now: Date = new Date()
): HabitMomentum {
  const todayKey = getLocalDateKey(now);
  const habitLogs = logs.filter((l) => l.habitId === habit.id);
  const logByDate = new Map<string, HabitLog>();
  for (const log of habitLogs) {
    logByDate.set(log.dateKey, log);
  }

  const todayLog = logByDate.get(todayKey);

  // Weekly quota habits use a 2-week rolling window against weekly target
  if (habit.scheduleType === 'weekly_quota') {
    const thisWeek = getWeeklyProgress(habit, todayKey, habitLogs);
    const lastWeekKey = addDaysToDateKey(todayKey, -7);
    const lastWeek = getWeeklyProgress(habit, lastWeekKey, habitLogs);
    const done = thisWeek.done + lastWeek.done;
    const target = Math.max(1, thisWeek.target * 2);
    const score = Math.min(100, Math.round((done / target) * 100));
    const graceShields = Math.min(2, Math.floor(done / 4));
    return {
      score,
      recentDone: done,
      recentDue: target,
      graceShields,
      todayLog,
    };
  }

  let dueCount = 0;
  let weightedDone = 0;
  let consecutiveWins = 0;
  let missedCount = 0;

  // Walk oldest -> newest across the past 14 days (excluding today if not logged yet)
  for (let offset = 13; offset >= 0; offset--) {
    const dayKey = addDaysToDateKey(todayKey, -offset);
    const log = logByDate.get(dayKey);
    const isDue = isHabitDueOnDate(habit, dayKey, habitLogs);

    if (offset === 0 && !log) {
      // Today hasn't ended yet: don't penalize an unlogged today
      continue;
    }

    if (isDue || log) {
      dueCount += 1;
      if (log && log.level !== 'slipped') {
        weightedDone += LEVEL_WEIGHTS[log.level];
        consecutiveWins += 1;
      } else {
        missedCount += 1;
      }
    }
  }

  // Every 4 wins banks 1 Grace Shield (max 2), which softens up to 2 missed days
  const earnedShields = Math.min(2, Math.floor(consecutiveWins / 4));
  const absorbedMisses = Math.min(earnedShields, missedCount);
  const graceShields = Math.max(0, earnedShields - absorbedMisses);

  const effectiveDone = weightedDone + absorbedMisses * 0.85;
  const score =
    dueCount === 0
      ? todayLog && todayLog.level !== 'slipped'
        ? 100
        : 75 // Gentle starting momentum for brand-new habits
      : Math.min(100, Math.round((effectiveDone / dueCount) * 100));

  return {
    score,
    recentDone: Math.round(weightedDone),
    recentDue: dueCount,
    graceShields,
    todayLog,
  };
}

export function computeOverallMomentum(
  habits: Habit[],
  logs: HabitLog[],
  now: Date = new Date()
): { score: number; totalGraceShields: number } {
  const active = habits.filter((h) => !h.archived);
  if (active.length === 0) {
    return { score: 100, totalGraceShields: 0 };
  }
  let sum = 0;
  let shields = 0;
  for (const h of active) {
    const m = computeHabitMomentum(h, logs, now);
    sum += m.score;
    shields += m.graceShields;
  }
  return {
    score: Math.round(sum / active.length),
    totalGraceShields: shields,
  };
}
