import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeFocusRemainingSeconds,
  computeFocusXp,
  computeHabitMomentum,
  computeOverallMomentum,
  computeXpForLog,
  createDefaultFocusTimer,
  getCurrentTimeBucket,
  getLevelInfo,
  getLocalDateKey,
  getRelaxStatus,
  getTodayFocusSummary,
  getWeeklyProgress,
  isHabitDueOnDate,
  partitionFocusHabits,
} from '../index';
import { Habit, HabitLog } from '../types';

function makeHabit(overrides: Partial<Habit> = {}): Habit {
  return {
    id: 'h1',
    title: 'Test Habit',
    kind: 'build',
    timeBucket: 'morning',
    scheduleType: 'daily',
    weekdays: [0, 1, 2, 3, 4, 5, 6],
    weeklyTarget: 3,
    intervalDays: 2,
    minimumLabel: '1 min',
    standardLabel: '10 min',
    bonusLabel: '20 min',
    tinyFirstStep: 'Just sit down',
    archived: false,
    sortOrder: 0,
    createdAt: '2026-11-01T08:00:00.000Z',
    ...overrides,
  };
}

test('getCurrentTimeBucket partitions morning, work, evening', () => {
  assert.equal(getCurrentTimeBucket(new Date(2026, 11, 2, 8, 30)), 'morning');
  assert.equal(getCurrentTimeBucket(new Date(2026, 11, 2, 14, 0)), 'work');
  assert.equal(getCurrentTimeBucket(new Date(2026, 11, 2, 21, 0)), 'evening');
  assert.equal(getCurrentTimeBucket(new Date(2026, 11, 2, 2, 0)), 'evening');
});

test('isHabitDueOnDate respects weekdays, weekly_quota, and interval schedules', () => {
  const weekdayHabit = makeHabit({
    id: 'wd',
    scheduleType: 'weekdays',
    weekdays: [1, 3, 5], // Mon, Wed, Fri
  });
  // 2026-12-02 is Wednesday (day 3)
  assert.equal(isHabitDueOnDate(weekdayHabit, '2026-12-02', []), true);
  // 2026-12-03 is Thursday (day 4)
  assert.equal(isHabitDueOnDate(weekdayHabit, '2026-12-03', []), false);

  const quotaHabit = makeHabit({
    id: 'wq',
    scheduleType: 'weekly_quota',
    weeklyTarget: 2,
  });
  const logs: HabitLog[] = [
    { id: '1', habitId: 'wq', dateKey: '2026-11-30', level: 'standard', xpEarned: 20, completedAt: '2026-11-30T10:00:00Z' },
    { id: '2', habitId: 'wq', dateKey: '2026-12-01', level: 'minimum', xpEarned: 14, completedAt: '2026-12-01T10:00:00Z' },
  ];
  assert.deepEqual(getWeeklyProgress(quotaHabit, '2026-12-02', logs), { done: 2, target: 2 });
  assert.equal(isHabitDueOnDate(quotaHabit, '2026-12-02', logs), false);

  const intervalHabit = makeHabit({
    id: 'iv',
    scheduleType: 'interval',
    intervalDays: 3,
  });
  const ivLogs: HabitLog[] = [
    { id: '3', habitId: 'iv', dateKey: '2026-11-30', level: 'standard', xpEarned: 20, completedAt: '2026-11-30T10:00:00Z' },
  ];
  assert.equal(isHabitDueOnDate(intervalHabit, '2026-12-02', ivLogs), false);
  assert.equal(isHabitDueOnDate(intervalHabit, '2026-12-03', ivLogs), true);
});

test('partitionFocusHabits separates rightNow, laterToday, and completedToday', () => {
  const now = new Date(2026, 11, 2, 9, 0); // Morning
  const todayKey = getLocalDateKey(now);
  const hMorning = makeHabit({ id: 'm', timeBucket: 'morning', sortOrder: 0 });
  const hAny = makeHabit({ id: 'a', timeBucket: 'anytime', sortOrder: 1 });
  const hEvening = makeHabit({ id: 'e', timeBucket: 'evening', sortOrder: 2 });
  const hDone = makeHabit({ id: 'd', timeBucket: 'morning', sortOrder: 3 });

  const logs: HabitLog[] = [
    { id: 'l1', habitId: 'd', dateKey: todayKey, level: 'minimum', xpEarned: 14, completedAt: now.toISOString() },
  ];

  const res = partitionFocusHabits([hMorning, hAny, hEvening, hDone], logs, now);
  assert.deepEqual(res.rightNow.map((h) => h.id), ['m', 'a']);
  assert.deepEqual(res.laterToday.map((h) => h.id), ['e']);
  assert.deepEqual(res.completedToday.map((h) => h.id), ['d']);
});

test('anti-shame momentum softens single miss with earned grace shield', () => {
  const now = new Date(2026, 11, 2, 15, 0);
  const habit = makeHabit({ id: 'm1', scheduleType: 'daily' });
  const logs: HabitLog[] = [];
  // Complete 6 days in a row, miss 1 day, complete 5 more days
  for (let offset = 13; offset >= 1; offset--) {
    if (offset === 6) continue;
    const d = new Date(now);
    d.setDate(d.getDate() - offset);
    const dk = getLocalDateKey(d);
    logs.push({
      id: `log-${dk}`,
      habitId: 'm1',
      dateKey: dk,
      level: 'standard',
      xpEarned: 20,
      completedAt: d.toISOString(),
    });
  }

  const m = computeHabitMomentum(habit, logs, now);
  assert.ok(m.score >= 95, `Expected momentum >= 95 with grace shield, got ${m.score}`);
  const overall = computeOverallMomentum([habit], logs, now);
  assert.equal(overall.score, m.score);
});

test('XP and leveling calculations reward low-battery minimum wins', () => {
  assert.equal(computeXpForLog('minimum', false), 14);
  assert.equal(computeXpForLog('minimum', true), 18);
  assert.equal(computeXpForLog('slipped', false), 5);

  const lvl1 = getLevelInfo(40);
  assert.equal(lvl1.level, 1);
  assert.equal(lvl1.progressPct, 50);

  const lvl2 = getLevelInfo(80);
  assert.equal(lvl2.level, 2);
});

test('getRelaxStatus computes elapsed minutes and next hourly nudge countdown', () => {
  const start = new Date('2026-12-03T10:00:00.000Z');
  const after25 = new Date('2026-12-03T10:25:00.000Z');
  const after75 = new Date('2026-12-03T11:15:00.000Z');

  assert.deepEqual(getRelaxStatus(false, null, 60, after25), {
    active: false,
    elapsedMinutes: 0,
    nextNudgeInMinutes: 60,
  });
  assert.deepEqual(getRelaxStatus(true, start.toISOString(), 60, after25), {
    active: true,
    elapsedMinutes: 25,
    nextNudgeInMinutes: 35,
  });
  assert.deepEqual(getRelaxStatus(true, start.toISOString(), 60, after75), {
    active: true,
    elapsedMinutes: 75,
    nextNudgeInMinutes: 45,
  });
});

test('focus timer helpers compute remaining seconds, XP, and daily summary', () => {
  const base = createDefaultFocusTimer();
  assert.equal(computeFocusRemainingSeconds(base), 25 * 60);

  const now = new Date('2026-12-12T10:00:00.000Z');
  const running = {
    ...base,
    phase: 'focus' as const,
    targetEndsAt: new Date(now.getTime() + 90_000).toISOString(),
    remainingSeconds: 25 * 60,
    isPaused: false,
  };
  assert.equal(computeFocusRemainingSeconds(running, now), 90);

  const paused = {
    ...running,
    isPaused: true,
    remainingSeconds: 420,
  };
  assert.equal(computeFocusRemainingSeconds(paused, now), 420);

  assert.equal(computeFocusXp(25), 30);
  assert.equal(computeFocusXp(5), 10);

  const summary = getTodayFocusSummary(
    [
      {
        id: 'fs-1',
        dateKey: '2026-12-12',
        intention: 'Bio notes',
        durationMinutes: 25,
        linkedHabitId: null,
        xpEarned: 30,
        completedAt: '2026-12-12T10:25:00.000Z',
      },
      {
        id: 'fs-2',
        dateKey: '2026-12-12',
        intention: 'Math set',
        durationMinutes: 35,
        linkedHabitId: null,
        xpEarned: 42,
        completedAt: '2026-12-12T11:10:00.000Z',
      },
      {
        id: 'fs-old',
        dateKey: '2026-12-11',
        intention: 'Yesterday',
        durationMinutes: 45,
        linkedHabitId: null,
        xpEarned: 54,
        completedAt: '2026-12-11T15:00:00.000Z',
      },
    ],
    '2026-12-12'
  );
  assert.deepEqual(summary, { totalMinutes: 60, sessionCount: 2 });
});
