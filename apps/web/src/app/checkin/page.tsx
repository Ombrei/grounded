'use client';

import React, { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { BatteryLow, Check, Play, Sun, Sunset, X } from 'lucide-react';
import { getDesktopBridge } from '@/lib/desktopBridge';
import { useGrounded } from '@/lib/store';

function CheckinContent() {
  const searchParams = useSearchParams();
  const period = searchParams.get('period') || 'morning';
  const {
    state,
    rightNowHabits,
    overallMomentum,
    toggleLowBatteryMode,
    logHabit,
    setJustStartHabit,
  } = useGrounded();

  const bridge = getDesktopBridge();

  const closeOrHome = async () => {
    if (bridge) {
      await bridge.closeCurrentPopup();
    } else {
      window.location.href = '/';
    }
  };

  return (
    <div className="grounded-backdrop flex min-h-screen items-center justify-center p-4">
      <div className="surface-hud relative w-full max-w-md rounded-2xl p-6">
        <button
          onClick={closeOrHome}
          className="absolute right-4 top-4 rounded-lg p-1.5"
          style={{ color: 'var(--text-muted)' }}
          aria-label="Dismiss"
        >
          <X className="h-4 w-4" />
        </button>

        <div
          className="font-mono-num flex items-center gap-2 text-[11px] font-medium uppercase tracking-widest"
          style={{ color: 'var(--blue)' }}
        >
          {period === 'evening' ? (
            <Sunset className="h-3.5 w-3.5" />
          ) : (
            <Sun className="h-3.5 w-3.5" />
          )}
          {period === 'evening' ? 'Evening Check-In' : 'Morning Check-In'}
        </div>

        <h1
          className="font-display mt-2 text-2xl font-medium"
          style={{ color: 'var(--text-main)' }}
        >
          How is your battery right now?
        </h1>
        <p className="mt-1 text-xs" style={{ color: 'var(--text-muted)' }}>
          14-day rhythm is{' '}
          <span className="font-mono-num font-semibold" style={{ color: 'var(--sage)' }}>
            {overallMomentum}%
          </span>
          . Pick one small anchor.
        </p>

        <div className="mt-4 grid grid-cols-2 gap-2">
          <button
            onClick={() => {
              if (!state.progress.lowBatteryMode) toggleLowBatteryMode();
            }}
            className="tactile-btn flex items-center justify-center gap-2 rounded-xl border py-2.5 text-xs font-semibold"
            style={{
              borderColor: state.progress.lowBatteryMode
                ? 'var(--spark)'
                : 'var(--border-subtle)',
              backgroundColor: state.progress.lowBatteryMode
                ? 'var(--spark-soft)'
                : 'var(--surface-inset)',
              color: state.progress.lowBatteryMode ? 'var(--spark)' : 'var(--text-muted)',
            }}
          >
            <BatteryLow className="h-4 w-4" />
            Low Battery
          </button>

          <button
            onClick={() => {
              if (state.progress.lowBatteryMode) toggleLowBatteryMode();
            }}
            className="tactile-btn flex items-center justify-center gap-2 rounded-xl border py-2.5 text-xs font-semibold"
            style={{
              borderColor: !state.progress.lowBatteryMode
                ? 'var(--sage)'
                : 'var(--border-subtle)',
              backgroundColor: !state.progress.lowBatteryMode
                ? 'var(--sage-soft)'
                : 'var(--surface-inset)',
              color: !state.progress.lowBatteryMode ? 'var(--sage)' : 'var(--text-muted)',
            }}
          >
            Steady Energy
          </button>
        </div>

        <div className="mt-5 space-y-2">
          {rightNowHabits.slice(0, 3).map((habit, i) => (
            <div
              key={habit.id}
              className="flex items-center justify-between gap-3 rounded-xl border p-3"
              style={{
                borderColor: 'var(--border-subtle)',
                borderLeft: i === 0 ? '2px solid var(--spark)' : undefined,
                backgroundColor: 'var(--surface-inset)',
              }}
            >
              <div className="min-w-0">
                <div
                  className="truncate text-sm font-semibold"
                  style={{ color: 'var(--text-main)' }}
                >
                  {habit.title}
                </div>
                <div className="truncate text-xs" style={{ color: 'var(--text-muted)' }}>
                  {state.progress.lowBatteryMode ? habit.minimumLabel : habit.standardLabel}
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  onClick={() => setJustStartHabit(habit)}
                  className="tactile-btn rounded-lg p-2"
                  style={{
                    backgroundColor: i === 0 ? 'var(--spark)' : 'var(--surface-2)',
                    color: i === 0 ? 'var(--spark-ink)' : 'var(--spark)',
                  }}
                  title="2-Min Just Start"
                >
                  <Play className="h-3.5 w-3.5" />
                </button>
                <button
                  onClick={() =>
                    logHabit(
                      habit.id,
                      state.progress.lowBatteryMode ? 'minimum' : 'standard'
                    )
                  }
                  className="tactile-btn rounded-lg p-2"
                  style={{ backgroundColor: 'var(--sage-soft)', color: 'var(--sage)' }}
                  title="Mark Done"
                >
                  <Check className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
          {rightNowHabits.length === 0 && (
            <div
              className="rounded-xl border p-4 text-center text-sm"
              style={{
                borderColor: 'var(--border-subtle)',
                color: 'var(--sage)',
              }}
            >
              All Right Now habits are already checked off.
            </div>
          )}
        </div>

        <button
          onClick={closeOrHome}
          className="tactile-btn mt-5 w-full rounded-xl border py-2.5 text-sm font-medium"
          style={{
            borderColor: 'var(--border-strong)',
            backgroundColor: 'var(--surface-2)',
            color: 'var(--text-main)',
          }}
        >
          Back to what I was doing
        </button>
      </div>
    </div>
  );
}

export default function CheckinPage() {
  return (
    <Suspense fallback={<div className="min-h-screen" style={{ backgroundColor: 'var(--bg-canvas)' }} />}>
      <CheckinContent />
    </Suspense>
  );
}
