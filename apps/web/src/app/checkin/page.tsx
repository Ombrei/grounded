'use client';

import React, { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { BatteryLow, Check, Flame, Sun, Sunset, X, Zap } from 'lucide-react';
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
      <div className="glass-hud relative w-full max-w-md rounded-3xl p-6">
        <button
          onClick={closeOrHome}
          className="absolute right-4 top-4 rounded-full p-2 text-slate-400 hover:bg-white/10 hover:text-white"
          aria-label="Dismiss"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-indigo-300">
          {period === 'evening' ? (
            <Sunset className="h-4 w-4 text-amber-300" />
          ) : (
            <Sun className="h-4 w-4 text-teal-300" />
          )}
          {period === 'evening' ? 'Evening Wind-Down Check-In' : 'Morning Grounding Check-In'}
        </div>

        <h1 className="mt-2 text-xl font-bold text-white">
          How is your battery right now?
        </h1>
        <p className="mt-1 text-xs text-slate-300">
          Rolling momentum is <span className="font-semibold text-teal-300">{overallMomentum}%</span>. Pick one tiny anchor—no overwhelm.
        </p>

        <div className="mt-4 grid grid-cols-2 gap-2">
          <button
            onClick={() => {
              if (!state.progress.lowBatteryMode) toggleLowBatteryMode();
            }}
            className={`tactile-btn flex items-center justify-center gap-2 rounded-2xl border py-2.5 text-xs font-semibold ${
              state.progress.lowBatteryMode
                ? 'border-amber-400 bg-amber-500/25 text-amber-100'
                : 'border-white/15 bg-white/5 text-slate-300 hover:bg-white/10'
            }`}
          >
            <BatteryLow className="h-4 w-4" />
            Low Battery (Minimums)
          </button>

          <button
            onClick={() => {
              if (state.progress.lowBatteryMode) toggleLowBatteryMode();
            }}
            className={`tactile-btn flex items-center justify-center gap-2 rounded-2xl border py-2.5 text-xs font-semibold ${
              !state.progress.lowBatteryMode
                ? 'border-teal-400 bg-teal-500/20 text-teal-100'
                : 'border-white/15 bg-white/5 text-slate-300 hover:bg-white/10'
            }`}
          >
            <Flame className="h-4 w-4" />
            Steady Energy
          </button>
        </div>

        <div className="mt-5 space-y-2.5">
          {rightNowHabits.slice(0, 3).map((habit) => (
            <div
              key={habit.id}
              className="flex items-center justify-between gap-3 rounded-2xl border border-white/12 bg-white/5 p-3"
            >
              <div className="min-w-0">
                <div className="truncate text-sm font-semibold text-white">{habit.title}</div>
                <div className="truncate text-xs text-slate-300">
                  {state.progress.lowBatteryMode ? habit.minimumLabel : habit.standardLabel}
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  onClick={() => setJustStartHabit(habit)}
                  className="tactile-btn rounded-xl bg-white/10 p-2 text-teal-300 hover:bg-white/20"
                  title="2-Min Just Start"
                >
                  <Zap className="h-4 w-4" />
                </button>
                <button
                  onClick={() =>
                    logHabit(
                      habit.id,
                      state.progress.lowBatteryMode ? 'minimum' : 'standard'
                    )
                  }
                  className="tactile-btn rounded-xl bg-teal-500/85 p-2 text-slate-950 hover:bg-teal-400"
                  title="Mark Done"
                >
                  <Check className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
          {rightNowHabits.length === 0 && (
            <div className="rounded-2xl border border-white/10 bg-white/5 p-4 text-center text-sm text-teal-200">
              All Right Now habits are already checked off!
            </div>
          )}
        </div>

        <button
          onClick={closeOrHome}
          className="tactile-btn mt-5 w-full rounded-2xl border border-white/15 bg-white/10 py-2.5 text-sm font-medium text-white hover:bg-white/15"
        >
          Back to what I was doing
        </button>
      </div>
    </div>
  );
}

export default function CheckinPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-slate-950" />}>
      <CheckinContent />
    </Suspense>
  );
}
