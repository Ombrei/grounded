'use client';

import React, { useMemo, useState } from 'react';
import { Check, ChevronDown, ChevronRight, Play, RotateCcw, Shield } from 'lucide-react';
import {
  computeHabitMomentum,
  getLocalDateKey,
  getWeeklyProgress,
  Habit,
} from '@grounded/shared';
import { useGrounded } from '@/lib/store';

export function HabitCard({
  habit,
  variant = 'featured',
  completedToday = false,
}: {
  habit: Habit;
  variant?: 'featured' | 'row';
  completedToday?: boolean;
}) {
  const { state, logHabit, unlogHabitToday, setJustStartHabit } = useGrounded();
  const [expanded, setExpanded] = useState(false);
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
  const metaParts: string[] = [
    habit.kind === 'avoid' ? 'Avoid & swap' : habit.timeBucket,
    `${momentum.score}% rhythm`,
  ];
  if (weekly) metaParts.push(`${weekly.done}/${weekly.target} this wk`);

  // Compact hairline row variant for queue & completed items
  if (variant === 'row') {
    if (completedToday && todayLog) {
      return (
        <div
          className="flex items-center justify-between gap-3 py-3"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <div className="flex min-w-0 items-center gap-3">
            <span
              className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md"
              style={{ backgroundColor: 'var(--sage-soft)', color: 'var(--sage)' }}
            >
              <Check className="h-3.5 w-3.5" />
            </span>
            <div className="min-w-0">
              <div
                className="truncate text-sm font-medium"
                style={{ color: 'var(--text-main)' }}
              >
                {habit.title}
              </div>
              <div
                className="font-mono-num text-[11px]"
                style={{ color: 'var(--text-soft)' }}
              >
                {todayLog.level} · +{todayLog.xpEarned} XP
              </div>
            </div>
          </div>
          <button
            onClick={() => unlogHabitToday(habit.id)}
            className="tactile-btn inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs"
            style={{ color: 'var(--text-muted)' }}
          >
            <RotateCcw className="h-3 w-3" /> Undo
          </button>
        </div>
      );
    }

    return (
      <div className="py-3.5">
        <div className="flex items-center justify-between gap-3">
          <button
            onClick={() => setExpanded((e) => !e)}
            className="flex min-w-0 flex-1 items-start gap-2.5 text-left"
          >
            <span className="mt-1 shrink-0" style={{ color: 'var(--text-soft)' }}>
              {expanded ? (
                <ChevronDown className="h-4 w-4" />
              ) : (
                <ChevronRight className="h-4 w-4" />
              )}
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                <h3
                  className="text-sm font-semibold"
                  style={{ color: 'var(--text-main)' }}
                >
                  {habit.title}
                </h3>
                <span
                  className="font-mono-num text-[11px]"
                  style={{ color: 'var(--text-soft)' }}
                >
                  {metaParts.join(' · ')}
                </span>
              </div>
              <p className="mt-0.5 truncate text-xs" style={{ color: 'var(--text-muted)' }}>
                {lowBattery ? habit.minimumLabel : habit.standardLabel}
              </p>
            </div>
          </button>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              onClick={() => setJustStartHabit(habit)}
              title="2-Min Just Start"
              className="tactile-btn flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium"
              style={{
                borderColor: 'var(--border-subtle)',
                backgroundColor: 'var(--surface-inset)',
                color: 'var(--text-main)',
              }}
            >
              <Play className="h-3 w-3" style={{ color: 'var(--spark)' }} />
              2m
            </button>
            <button
              onClick={() => logHabit(habit.id, lowBattery ? 'minimum' : 'standard')}
              title={lowBattery ? 'Log Minimum' : 'Log Standard'}
              className="tactile-btn flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold"
              style={{
                backgroundColor: 'var(--sage-soft)',
                color: 'var(--sage)',
              }}
            >
              <Check className="h-3.5 w-3.5" />
              Done
            </button>
          </div>
        </div>

        {expanded && (
          <div
            className="mt-3 ml-6 space-y-2.5 border-l pl-3.5"
            style={{ borderColor: 'var(--border-subtle)' }}
          >
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              First step: <span style={{ color: 'var(--text-main)' }}>{habit.tinyFirstStep}</span>
              {habit.kind === 'avoid' && habit.replacementAction && (
                <>
                  {' · '}Swap: <span style={{ color: 'var(--sand)' }}>{habit.replacementAction}</span>
                </>
              )}
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => logHabit(habit.id, 'minimum')}
                className="tactile-btn rounded-lg border px-2.5 py-1.5 text-xs"
                style={{
                  borderColor: 'var(--border-subtle)',
                  backgroundColor: 'var(--surface-inset)',
                  color: 'var(--text-main)',
                }}
              >
                <span style={{ color: 'var(--sage)' }}>Min:</span> {habit.minimumLabel}
              </button>
              <button
                onClick={() => logHabit(habit.id, 'standard')}
                className="tactile-btn rounded-lg border px-2.5 py-1.5 text-xs"
                style={{
                  borderColor: 'var(--border-subtle)',
                  backgroundColor: 'var(--surface-inset)',
                  color: 'var(--text-main)',
                }}
              >
                <span style={{ color: 'var(--blue)' }}>Std:</span> {habit.standardLabel}
              </button>
              {habit.bonusLabel && (
                <button
                  onClick={() => logHabit(habit.id, 'bonus')}
                  className="tactile-btn rounded-lg border px-2.5 py-1.5 text-xs"
                  style={{
                    borderColor: 'var(--border-subtle)',
                    backgroundColor: 'var(--surface-inset)',
                    color: 'var(--text-main)',
                  }}
                >
                  <span style={{ color: 'var(--sand)' }}>Bonus:</span> {habit.bonusLabel}
                </button>
              )}
              {habit.kind === 'avoid' && (
                <button
                  onClick={() => logHabit(habit.id, 'slipped', 'Logged honestly without shame')}
                  className="tactile-btn rounded-lg px-2.5 py-1.5 text-xs"
                  style={{ color: 'var(--text-soft)' }}
                >
                  Slipped (+5 XP)
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    );
  }

  // Featured "Up Next" Hero Focus Card
  return (
    <article
      className="surface-card rounded-2xl p-5 sm:p-6"
      style={{
        borderLeft: '3px solid var(--spark)',
      }}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span
              className="font-mono-num text-[11px] font-semibold uppercase tracking-widest"
              style={{ color: 'var(--spark)' }}
            >
              Up Next
            </span>
            <span
              className="font-mono-num text-[11px]"
              style={{ color: 'var(--text-soft)' }}
            >
              · {metaParts.join(' · ')}
            </span>
          </div>
          <h3
            className="font-display mt-1.5 text-2xl font-medium"
            style={{ color: 'var(--text-main)' }}
          >
            {habit.title}
          </h3>
        </div>

        {momentum.graceShields > 0 && (
          <div
            className="font-mono-num inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs"
            style={{ backgroundColor: 'var(--blue-soft)', color: 'var(--blue)' }}
            title="Grace Shields absorb missed days without losing momentum"
          >
            <Shield className="h-3.5 w-3.5" />
            {momentum.graceShields} shield
          </div>
        )}
      </div>

      {/* Primary Tiny First Step + 2m Spark CTA */}
      <div
        className="mt-4 flex flex-col justify-between gap-3 rounded-xl border p-3.5 sm:flex-row sm:items-center"
        style={{
          borderColor: 'var(--border-subtle)',
          backgroundColor: 'var(--surface-inset)',
        }}
      >
        <div className="text-sm">
          <span
            className="font-mono-num mr-2 text-[11px] uppercase tracking-wider"
            style={{ color: 'var(--text-soft)' }}
          >
            First step
          </span>
          <span style={{ color: 'var(--text-main)' }}>{habit.tinyFirstStep}</span>
          {habit.kind === 'avoid' && habit.replacementAction && (
            <div className="mt-1 text-xs" style={{ color: 'var(--sand)' }}>
              Swap: {habit.replacementAction}
            </div>
          )}
        </div>

        <button
          onClick={() => setJustStartHabit(habit)}
          className="tactile-btn inline-flex shrink-0 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold"
          style={{
            backgroundColor: 'var(--spark)',
            color: 'var(--spark-ink)',
          }}
        >
          <Play className="h-4 w-4" />
          Start 2 min
        </button>
      </div>

      {/* Scaled Completion Tiers */}
      {lowBattery ? (
        <button
          onClick={() => logHabit(habit.id, 'minimum')}
          className="tactile-btn mt-4 flex w-full items-center justify-between rounded-xl border px-4 py-3 text-left"
          style={{
            borderColor: 'var(--sage)',
            backgroundColor: 'var(--sage-soft)',
            color: 'var(--text-main)',
          }}
        >
          <div>
            <div
              className="font-mono-num text-[11px] font-semibold uppercase tracking-wider"
              style={{ color: 'var(--sage)' }}
            >
              Low-Battery Minimum (+18 XP)
            </div>
            <div className="mt-0.5 text-sm font-medium">{habit.minimumLabel}</div>
          </div>
          <Check className="h-4 w-4 shrink-0" style={{ color: 'var(--sage)' }} />
        </button>
      ) : (
        <div className="mt-4 space-y-2.5">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            <button
              onClick={() => logHabit(habit.id, 'minimum')}
              className="tactile-btn rounded-xl border px-3.5 py-2.5 text-left"
              style={{
                borderColor: 'var(--border-subtle)',
                backgroundColor: 'var(--surface-inset)',
              }}
            >
              <div
                className="font-mono-num text-[11px] font-semibold uppercase tracking-wider"
                style={{ color: 'var(--sage)' }}
              >
                Minimum · +14
              </div>
              <div className="mt-0.5 text-xs" style={{ color: 'var(--text-main)' }}>
                {habit.minimumLabel}
              </div>
            </button>

            <button
              onClick={() => logHabit(habit.id, 'standard')}
              className="tactile-btn rounded-xl border px-3.5 py-2.5 text-left"
              style={{
                borderColor: 'var(--blue)',
                backgroundColor: 'var(--blue-soft)',
              }}
            >
              <div
                className="font-mono-num text-[11px] font-semibold uppercase tracking-wider"
                style={{ color: 'var(--blue)' }}
              >
                Standard · +20
              </div>
              <div className="mt-0.5 text-xs font-medium" style={{ color: 'var(--text-main)' }}>
                {habit.standardLabel}
              </div>
            </button>

            {habit.bonusLabel ? (
              <button
                onClick={() => logHabit(habit.id, 'bonus')}
                className="tactile-btn rounded-xl border px-3.5 py-2.5 text-left"
                style={{
                  borderColor: 'var(--border-subtle)',
                  backgroundColor: 'var(--sand-soft)',
                }}
              >
                <div
                  className="font-mono-num text-[11px] font-semibold uppercase tracking-wider"
                  style={{ color: 'var(--sand)' }}
                >
                  Bonus · +30
                </div>
                <div className="mt-0.5 text-xs" style={{ color: 'var(--text-main)' }}>
                  {habit.bonusLabel}
                </div>
              </button>
            ) : (
              <div
                className="flex items-center rounded-xl border px-3.5 py-2.5 text-xs"
                style={{
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-soft)',
                }}
              >
                Steady wins are plenty.
              </div>
            )}
          </div>

          {habit.kind === 'avoid' && (
            <div className="flex justify-end">
              <button
                onClick={() => logHabit(habit.id, 'slipped', 'Logged honestly without shame')}
                className="tactile-btn rounded-lg px-2.5 py-1 text-xs"
                style={{ color: 'var(--text-soft)' }}
              >
                Slipped — log honestly (+5 XP)
              </button>
            </div>
          )}
        </div>
      )}
    </article>
  );
}
