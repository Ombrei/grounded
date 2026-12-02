'use client';

import React, { useMemo } from 'react';
import {
  BatteryLow,
  Check,
  Flame,
  Play,
  RotateCcw,
  Shield,
  Sparkles,
  Zap,
} from 'lucide-react';
import {
  computeHabitMomentum,
  getLocalDateKey,
  getWeeklyProgress,
  Habit,
} from '@grounded/shared';
import { useGrounded } from '@/lib/store';

export function HabitCard({
  habit,
  completedToday = false,
}: {
  habit: Habit;
  completedToday?: boolean;
}) {
  const { state, logHabit, unlogHabitToday, setJustStartHabit } = useGrounded();
  const lowBattery = state.progress.lowBatteryMode;
  const dateKey = getLocalDateKey();

  const momentum = useMemo(
    () => computeHabitMomentum(habit, state.logs),
    [habit, state.logs]
  );

  const weekly = useMemo(
    () =>
      habit.scheduleType === 'weekly_quota'
        ? getWeeklyProgress(habit, dateKey, state.logs)
        : null,
    [habit, dateKey, state.logs]
  );

  const todayLog = momentum.todayLog;

  return (
    <div
      className={`glass-card rounded-3xl p-4 sm:p-5 transition-all ${
        completedToday ? 'opacity-75' : ''
      }`}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium uppercase tracking-wider ${
                habit.kind === 'avoid'
                  ? 'bg-amber-500/15 text-amber-300'
                  : 'bg-indigo-500/15 text-indigo-300'
              }`}
            >
              {habit.kind === 'avoid' ? 'Avoid & Replace' : habit.timeBucket}
            </span>
            {weekly && (
              <span className="rounded-full bg-teal-500/15 px-2.5 py-0.5 text-[11px] font-medium text-teal-300">
                {weekly.done}/{weekly.target} this wk
              </span>
            )}
            {lowBattery && (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/20 px-2 py-0.5 text-[11px] font-medium text-amber-200">
                <BatteryLow className="h-3 w-3" /> Low-Battery
              </span>
            )}
          </div>
          <h3 className="mt-2 text-base font-semibold text-white sm:text-lg">
            {habit.title}
          </h3>
          {habit.kind === 'avoid' && habit.replacementAction && (
            <p className="mt-1 text-xs text-amber-200/80">
              Healthy swap: {habit.replacementAction}
            </p>
          )}
        </div>

        <div className="flex items-center gap-2">
          <div
            className="flex items-center gap-1 rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-xs font-medium text-teal-300"
            title="14-day rolling anti-shame momentum"
          >
            <Flame className="h-3.5 w-3.5" />
            {momentum.score}%
          </div>
          {momentum.graceShields > 0 && (
            <div
              className="flex items-center gap-1 rounded-full border border-indigo-400/25 bg-indigo-500/15 px-2 py-1 text-xs text-indigo-200"
              title="Grace Shields absorb missed days without losing momentum"
            >
              <Shield className="h-3 w-3" />
              {momentum.graceShields}
            </div>
          )}
        </div>
      </div>

      {completedToday && todayLog ? (
        <div className="mt-4 flex items-center justify-between rounded-2xl border border-teal-400/25 bg-teal-500/10 px-3.5 py-2.5">
          <div className="flex items-center gap-2 text-sm text-teal-200">
            <Check className="h-4 w-4 text-teal-400" />
            <span>
              Logged <strong className="capitalize">{todayLog.level}</strong> (+{todayLog.xpEarned} XP)
            </span>
          </div>
          <button
            onClick={() => unlogHabitToday(habit.id)}
            className="tactile-btn inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs text-slate-300 hover:bg-white/10"
          >
            <RotateCcw className="h-3 w-3" /> Undo
          </button>
        </div>
      ) : (
        <div className="mt-4 space-y-2.5">
          {lowBattery ? (
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <button
                onClick={() => logHabit(habit.id, 'minimum')}
                className="tactile-btn flex flex-1 items-center justify-between rounded-2xl border border-amber-400/30 bg-amber-500/15 px-4 py-3 text-left text-sm font-medium text-amber-100 hover:bg-amber-500/25"
              >
                <span>
                  <span className="block text-[11px] uppercase tracking-wider text-amber-300">
                    Tiny Minimum Win
                  </span>
                  {habit.minimumLabel}
                </span>
                <Check className="h-4 w-4 shrink-0 text-amber-300" />
              </button>
              <button
                onClick={() => setJustStartHabit(habit)}
                className="tactile-btn flex items-center justify-center gap-1.5 rounded-2xl border border-white/15 bg-white/10 px-3.5 py-3 text-xs font-semibold text-white hover:bg-white/15"
              >
                <Play className="h-3.5 w-3.5 text-teal-300" />
                2m Start
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                <button
                  onClick={() => logHabit(habit.id, 'minimum')}
                  className="tactile-btn rounded-2xl border border-white/12 bg-white/5 px-3 py-2.5 text-left hover:border-teal-400/40 hover:bg-teal-500/10"
                >
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-teal-300">
                    Minimum (+14 XP)
                  </div>
                  <div className="mt-0.5 text-xs text-slate-200">{habit.minimumLabel}</div>
                </button>

                <button
                  onClick={() => logHabit(habit.id, 'standard')}
                  className="tactile-btn rounded-2xl border border-indigo-400/30 bg-indigo-500/15 px-3 py-2.5 text-left hover:bg-indigo-500/25"
                >
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-indigo-300">
                    Standard (+20 XP)
                  </div>
                  <div className="mt-0.5 text-xs text-white">{habit.standardLabel}</div>
                </button>

                {habit.bonusLabel ? (
                  <button
                    onClick={() => logHabit(habit.id, 'bonus')}
                    className="tactile-btn rounded-2xl border border-amber-400/25 bg-amber-500/10 px-3 py-2.5 text-left hover:bg-amber-500/20"
                  >
                    <div className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-amber-300">
                      <Sparkles className="h-3 w-3" /> Bonus (+30 XP)
                    </div>
                    <div className="mt-0.5 text-xs text-slate-200">{habit.bonusLabel}</div>
                  </button>
                ) : (
                  <button
                    onClick={() => setJustStartHabit(habit)}
                    className="tactile-btn flex items-center justify-center gap-1.5 rounded-2xl border border-white/12 bg-white/5 px-3 py-2.5 text-xs font-semibold text-white hover:bg-white/10"
                  >
                    <Play className="h-3.5 w-3.5 text-teal-300" />
                    2-Min Just Start
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                <span className="text-xs text-slate-400">
                  First step: <span className="text-slate-300">{habit.tinyFirstStep}</span>
                </span>
                <div className="flex items-center gap-2">
                  {habit.kind === 'avoid' && (
                    <button
                      onClick={() => logHabit(habit.id, 'slipped', 'Logged honestly without shame')}
                      className="tactile-btn rounded-xl border border-white/10 px-2.5 py-1 text-[11px] text-slate-300 hover:bg-white/10"
                    >
                      Slipped (Reflect +5 XP)
                    </button>
                  )}
                  <button
                    onClick={() => setJustStartHabit(habit)}
                    className="tactile-btn inline-flex items-center gap-1 rounded-xl bg-white/10 px-2.5 py-1 text-xs font-medium text-teal-200 hover:bg-white/15"
                  >
                    <Zap className="h-3 w-3" /> Just Start 2m
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
