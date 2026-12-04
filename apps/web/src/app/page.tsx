'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  BatteryLow,
  Briefcase,
  ChevronDown,
  ChevronRight,
  Gamepad2,
  Plus,
  Shield,
  Sun,
  Sunset,
} from 'lucide-react';
import { getRelaxStatus } from '@grounded/shared';
import { BrainDumpPanel } from '@/components/BrainDumpPanel';
import { HabitCard } from '@/components/HabitCard';
import { useGrounded } from '@/lib/store';

const BUCKET_META = {
  morning: {
    eyebrow: 'Morning Window',
    heading: 'Morning Focus',
    icon: Sun,
    hint: 'Start small — one tiny anchor sets the tone.',
  },
  work: {
    eyebrow: 'Work Window',
    heading: 'Work Focus',
    icon: Briefcase,
    hint: 'Only what belongs to this block is visible here.',
  },
  evening: {
    eyebrow: 'Evening Window',
    heading: 'Evening Wind-Down',
    icon: Sunset,
    hint: 'Gentle closure with zero streak pressure.',
  },
};

export default function HomeCockpitPage() {
  const {
    state,
    storageMode,
    userEmail,
    levelInfo,
    overallMomentum,
    totalGraceShields,
    rightNowHabits,
    laterTodayHabits,
    completedTodayHabits,
    currentBucket,
    toggleLowBatteryMode,
    toggleRelaxMode,
  } = useGrounded();

  const [showLater, setShowLater] = useState(false);
  const [showDone, setShowDone] = useState(true);
  const [nowTick, setNowTick] = useState(() => Date.now());

  useEffect(() => {
    if (!state.progress.relaxMode) return;
    const t = setInterval(() => setNowTick(Date.now()), 30_000);
    return () => clearInterval(t);
  }, [state.progress.relaxMode]);

  const relaxStatus = getRelaxStatus(
    state.progress.relaxMode,
    state.progress.relaxStartedAt,
    state.progress.relaxIntervalMinutes,
    new Date(nowTick)
  );

  const meta = BUCKET_META[currentBucket];
  const BucketIcon = meta.icon;
  const heroHabit = rightNowHabits[0] ?? null;
  const remainingQueue = rightNowHabits.slice(1);

  return (
    <div className="space-y-8">
      {/* Unboxed Editorial Masthead + Inline Telemetry */}
      <section
        className="flex flex-col justify-between gap-6 border-b pb-6 md:flex-row md:items-end"
        style={{ borderColor: 'var(--border-subtle)' }}
      >
        <div>
          <div
            className="font-mono-num flex items-center gap-2 text-[11px] uppercase tracking-widest"
            style={{ color: 'var(--blue)' }}
          >
            <BucketIcon className="h-3.5 w-3.5" />
            <span>{meta.eyebrow}</span>
            <span style={{ color: 'var(--text-soft)' }}>·</span>
            {storageMode === 'supabase' ? (
              userEmail ? (
                <span style={{ color: 'var(--sage)' }}>Cloud Synced</span>
              ) : (
                <Link
                  href="/integrations"
                  className="underline decoration-dotted underline-offset-4"
                  style={{ color: 'var(--spark)' }}
                >
                  Sign in to sync
                </Link>
              )
            ) : (
              <span style={{ color: 'var(--text-soft)' }}>Local Mode</span>
            )}
          </div>
          <h1
            className="font-display mt-2 text-3xl font-medium sm:text-4xl"
            style={{ color: 'var(--text-main)' }}
          >
            {meta.heading}
          </h1>
          <p className="mt-1.5 text-sm" style={{ color: 'var(--text-muted)' }}>
            {meta.hint}
          </p>
        </div>

        {/* Inline Telemetry + Low-Battery Switch (no stat-box grid) */}
        <div className="flex flex-wrap items-center gap-6">
          <div>
            <div
              className="font-mono-num text-[11px] uppercase tracking-wider"
              style={{ color: 'var(--text-soft)' }}
            >
              14-Day Rhythm
            </div>
            <div className="mt-0.5 flex items-baseline gap-2.5">
              <span
                className="font-mono-num text-2xl font-semibold"
                style={{ color: 'var(--text-main)' }}
              >
                {overallMomentum}%
              </span>
              {totalGraceShields > 0 && (
                <span
                  className="font-mono-num inline-flex items-center gap-1 text-xs"
                  style={{ color: 'var(--blue)' }}
                >
                  <Shield className="h-3 w-3" />
                  {totalGraceShields}
                </span>
              )}
            </div>
            <div
              className="mt-1.5 h-1 w-28 overflow-hidden rounded-full"
              style={{ backgroundColor: 'var(--surface-2)' }}
            >
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: `${overallMomentum}%`,
                  backgroundColor: 'var(--sage)',
                }}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => toggleRelaxMode()}
              className="tactile-btn flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-semibold"
              style={{
                borderColor: state.progress.relaxMode
                  ? 'var(--blue)'
                  : 'var(--border-strong)',
                backgroundColor: state.progress.relaxMode
                  ? 'var(--blue-soft)'
                  : 'var(--surface-1)',
                color: state.progress.relaxMode ? 'var(--blue)' : 'var(--text-main)',
              }}
            >
              <Gamepad2 className="h-4 w-4" />
              {state.progress.relaxMode ? 'Break / Gaming: ON' : 'Break / Gaming'}
            </button>

            <button
              onClick={toggleLowBatteryMode}
              className="tactile-btn flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-semibold"
              style={{
                borderColor: state.progress.lowBatteryMode
                  ? 'var(--spark)'
                  : 'var(--border-strong)',
                backgroundColor: state.progress.lowBatteryMode
                  ? 'var(--spark-soft)'
                  : 'var(--surface-1)',
                color: state.progress.lowBatteryMode ? 'var(--spark)' : 'var(--text-main)',
              }}
            >
              <BatteryLow className="h-4 w-4" />
              {state.progress.lowBatteryMode ? 'Low-Battery: ON' : 'Low-Battery Mode'}
            </button>
          </div>
        </div>
      </section>

      {/* Calm Break / Gaming Mode Status Banner */}
      {relaxStatus.active && (
        <section
          className="surface-card flex flex-col justify-between gap-4 rounded-2xl p-4 sm:flex-row sm:items-center sm:px-5"
          style={{
            borderLeft: '3px solid var(--blue)',
            backgroundColor: 'var(--blue-soft)',
          }}
        >
          <div className="flex items-start gap-3">
            <Gamepad2 className="mt-0.5 h-5 w-5 shrink-0" style={{ color: 'var(--blue)' }} />
            <div>
              <div
                className="font-mono-num text-[11px] font-semibold uppercase tracking-widest"
                style={{ color: 'var(--blue)' }}
              >
                Break / Gaming Mode · {relaxStatus.elapsedMinutes}m in
              </div>
              <p className="mt-0.5 text-sm" style={{ color: 'var(--text-main)' }}>
                Floating HUD hidden and distraction nudges paused. Next body-reset check-in in{' '}
                <span className="font-mono-num font-semibold">
                  {relaxStatus.nextNudgeInMinutes}m
                </span>
                .
              </p>
            </div>
          </div>

          <button
            onClick={() => toggleRelaxMode(false)}
            className="tactile-btn shrink-0 rounded-xl border px-4 py-2 text-xs font-semibold"
            style={{
              borderColor: 'var(--border-strong)',
              backgroundColor: 'var(--surface-1)',
              color: 'var(--text-main)',
            }}
          >
            End Break
          </button>
        </section>
      )}

      {/* Asymmetric 2-Column Workspace */}
      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[1.65fr_1fr]">
        {/* Primary Focus Column */}
        <div className="space-y-6">
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2
                className="font-mono-num text-xs font-medium uppercase tracking-widest"
                style={{ color: 'var(--text-soft)' }}
              >
                Right Now ({rightNowHabits.length})
              </h2>
              <Link
                href="/habits"
                className="inline-flex items-center gap-1 text-xs font-medium"
                style={{ color: 'var(--blue)' }}
              >
                <Plus className="h-3.5 w-3.5" /> Manage Habits
              </Link>
            </div>

            {!heroHabit ? (
              <div className="surface-card rounded-2xl p-8 text-center">
                <h3
                  className="font-display text-xl font-medium"
                  style={{ color: 'var(--text-main)' }}
                >
                  This window is clear.
                </h3>
                <p className="mt-1.5 text-sm" style={{ color: 'var(--text-muted)' }}>
                  Everything due right now is handled. Step away guilt-free or park a thought on the right.
                </p>
              </div>
            ) : (
              <>
                <HabitCard habit={heroHabit} variant="featured" />

                {remainingQueue.length > 0 && (
                  <div className="surface-card rounded-2xl px-5 py-2">
                    <div
                      className="font-mono-num border-b py-2.5 text-[11px] uppercase tracking-widest"
                      style={{
                        borderColor: 'var(--border-subtle)',
                        color: 'var(--text-soft)',
                      }}
                    >
                      Also in this window ({remainingQueue.length})
                    </div>
                    <div className="divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
                      {remainingQueue.map((habit) => (
                        <HabitCard key={habit.id} habit={habit} variant="row" />
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </section>

          {/* Quiet Collapsible Sections */}
          {laterTodayHabits.length > 0 && (
            <section
              className="border-t pt-4"
              style={{ borderColor: 'var(--border-subtle)' }}
            >
              <button
                onClick={() => setShowLater((s) => !s)}
                className="flex w-full items-center justify-between text-left text-xs font-medium"
                style={{ color: 'var(--text-muted)' }}
              >
                <span>
                  Later today ({laterTodayHabits.length} tucked away to keep focus calm)
                </span>
                {showLater ? (
                  <ChevronDown className="h-4 w-4" />
                ) : (
                  <ChevronRight className="h-4 w-4" />
                )}
              </button>
              {showLater && (
                <div className="surface-card mt-3 divide-y rounded-2xl px-5 py-1">
                  {laterTodayHabits.map((habit) => (
                    <HabitCard key={habit.id} habit={habit} variant="row" />
                  ))}
                </div>
              )}
            </section>
          )}

          {completedTodayHabits.length > 0 && (
            <section
              className="border-t pt-4"
              style={{ borderColor: 'var(--border-subtle)' }}
            >
              <button
                onClick={() => setShowDone((s) => !s)}
                className="flex w-full items-center justify-between text-left text-xs font-medium"
                style={{ color: 'var(--sage)' }}
              >
                <span>Completed today ({completedTodayHabits.length})</span>
                {showDone ? (
                  <ChevronDown className="h-4 w-4" />
                ) : (
                  <ChevronRight className="h-4 w-4" />
                )}
              </button>
              {showDone && (
                <div className="surface-card mt-3 divide-y rounded-2xl px-5 py-1">
                  {completedTodayHabits.map((habit) => (
                    <HabitCard
                      key={habit.id}
                      habit={habit}
                      variant="row"
                      completedToday
                    />
                  ))}
                </div>
              )}
            </section>
          )}
        </div>

        {/* Sticky Companion Rail */}
        <aside className="space-y-5 lg:sticky lg:top-20">
          <BrainDumpPanel />

          <div className="surface-card rounded-2xl p-5">
            <div className="flex items-baseline justify-between">
              <span
                className="font-mono-num text-[11px] uppercase tracking-widest"
                style={{ color: 'var(--text-soft)' }}
              >
                Level {levelInfo.level}
              </span>
              <span
                className="font-mono-num text-xs"
                style={{ color: 'var(--text-muted)' }}
              >
                {state.progress.xp} XP
              </span>
            </div>
            <div
              className="font-display mt-1 text-lg font-medium"
              style={{ color: 'var(--text-main)' }}
            >
              {levelInfo.title}
            </div>
            <div
              className="mt-3 h-1.5 w-full overflow-hidden rounded-full"
              style={{ backgroundColor: 'var(--surface-2)' }}
            >
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: `${levelInfo.progressPct}%`,
                  backgroundColor: 'var(--sage)',
                }}
              />
            </div>
            <div className="mt-3 flex items-center justify-between text-xs">
              <span style={{ color: 'var(--text-soft)' }}>
                {levelInfo.currentLevelXp} / {levelInfo.nextLevelXp} to next unlock
              </span>
              <Link
                href="/themes"
                className="inline-flex items-center gap-1 font-medium"
                style={{ color: 'var(--blue)' }}
              >
                Rewards <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
