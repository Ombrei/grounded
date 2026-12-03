import { Habit, HabitLog, TimeBucket } from './types';

export function getLocalDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseDateKey(dateKey: string): Date {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 12, 0, 0, 0);
}

export function addDaysToDateKey(dateKey: string, deltaDays: number): string {
  const dt = parseDateKey(dateKey);
  dt.setDate(dt.getDate() + deltaDays);
  return getLocalDateKey(dt);
}

export function diffDaysDateKey(fromKey: string, toKey: string): number {
  const a = parseDateKey(fromKey);
  const b = parseDateKey(toKey);
  return Math.round((b.getTime() - a.getTime()) / 86_400_000);
}

export function getCurrentTimeBucket(date: Date = new Date()): Exclude<TimeBucket, 'anytime'> {
  const hour = date.getHours();
  if (hour >= 5 && hour < 12) return 'morning';
  if (hour >= 12 && hour < 18) return 'work';
  return 'evening';
}

export function getWeekStartKey(dateKey: string): string {
  const dt = parseDateKey(dateKey);
  const day = dt.getDay(); // 0 = Sun
  const diffToMon = (day + 6) % 7;
  dt.setDate(dt.getDate() - diffToMon);
  return getLocalDateKey(dt);
}

export function getWeeklyProgress(
  habit: Habit,
  dateKey: string,
  logs: HabitLog[]
): { done: number; target: number } {
  const weekStart = getWeekStartKey(dateKey);
  const weekEnd = addDaysToDateKey(weekStart, 6);
  const doneDays = new Set(
    logs
      .filter(
        (l) =>
          l.habitId === habit.id &&
          l.level !== 'slipped' &&
          l.dateKey >= weekStart &&
          l.dateKey <= weekEnd
      )
      .map((l) => l.dateKey)
  );
  return {
    done: doneDays.size,
    target: Math.max(1, habit.weeklyTarget || 3),
  };
}

export function isHabitDueOnDate(
  habit: Habit,
  dateKey: string,
  logs: HabitLog[]
): boolean {
  if (habit.archived) return false;

  const createdKey = habit.createdAt ? getLocalDateKey(new Date(habit.createdAt)) : dateKey;
  if (dateKey < createdKey) return false;

  switch (habit.scheduleType) {
    case 'daily':
      return true;
    case 'weekdays': {
      const dow = parseDateKey(dateKey).getDay();
      return habit.weekdays.includes(dow);
    }
    case 'weekly_quota': {
      const alreadyDoneOnDate = logs.some(
        (l) => l.habitId === habit.id && l.dateKey === dateKey && l.level !== 'slipped'
      );
      if (alreadyDoneOnDate) return true;
      const { done, target } = getWeeklyProgress(habit, dateKey, logs);
      return done < target;
    }
    case 'interval': {
      const interval = Math.max(1, habit.intervalDays || 2);
      const priorLogs = logs
        .filter((l) => l.habitId === habit.id && l.dateKey < dateKey && l.level !== 'slipped')
        .sort((a, b) => b.dateKey.localeCompare(a.dateKey));
      if (priorLogs.length === 0) return true;
      const daysSince = diffDaysDateKey(priorLogs[0].dateKey, dateKey);
      return daysSince >= interval;
    }
    default:
      return true;
  }
}

export function isBucketCurrentlyActive(
  habitBucket: TimeBucket,
  currentBucket: Exclude<TimeBucket, 'anytime'>
): boolean {
  return habitBucket === 'anytime' || habitBucket === currentBucket;
}

export function partitionFocusHabits(
  habits: Habit[],
  logs: HabitLog[],
  now: Date = new Date()
): {
  rightNow: Habit[];
  laterToday: Habit[];
  completedToday: Habit[];
  currentBucket: Exclude<TimeBucket, 'anytime'>;
  dateKey: string;
} {
  const dateKey = getLocalDateKey(now);
  const currentBucket = getCurrentTimeBucket(now);

  const sorted = [...habits]
    .filter((h) => !h.archived)
    .sort((a, b) => a.sortOrder - b.sortOrder);

  const todayLogsByHabit = new Map<string, HabitLog>();
  for (const log of logs) {
    if (log.dateKey === dateKey) {
      todayLogsByHabit.set(log.habitId, log);
    }
  }

  const rightNow: Habit[] = [];
  const laterToday: Habit[] = [];
  const completedToday: Habit[] = [];

  for (const habit of sorted) {
    const todayLog = todayLogsByHabit.get(habit.id);
    if (todayLog && todayLog.level !== 'slipped') {
      completedToday.push(habit);
      continue;
    }
    if (!isHabitDueOnDate(habit, dateKey, logs)) {
      continue;
    }
    if (isBucketCurrentlyActive(habit.timeBucket, currentBucket)) {
      rightNow.push(habit);
    } else {
      laterToday.push(habit);
    }
  }

  return { rightNow, laterToday, completedToday, currentBucket, dateKey };
}

export function getRelaxStatus(
  relaxMode: boolean,
  relaxStartedAt: string | null,
  intervalMinutes: number,
  now: Date = new Date()
): { active: boolean; elapsedMinutes: number; nextNudgeInMinutes: number } {
  const safeInterval = Math.max(15, intervalMinutes || 60);
  if (!relaxMode || !relaxStartedAt) {
    return { active: false, elapsedMinutes: 0, nextNudgeInMinutes: safeInterval };
  }
  const startedMs = new Date(relaxStartedAt).getTime();
  if (Number.isNaN(startedMs)) {
    return { active: true, elapsedMinutes: 0, nextNudgeInMinutes: safeInterval };
  }
  const elapsedMinutes = Math.max(0, Math.floor((now.getTime() - startedMs) / 60_000));
  const mod = elapsedMinutes % safeInterval;
  const nextNudgeInMinutes = mod === 0 ? safeInterval : safeInterval - mod;
  return { active: true, elapsedMinutes, nextNudgeInMinutes };
}
