'use client';

import React, { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { Clock, Sparkles, X, Zap } from 'lucide-react';
import { getDesktopBridge } from '@/lib/desktopBridge';
import { useGrounded } from '@/lib/store';

function NudgeContent() {
  const searchParams = useSearchParams();
  const reason = searchParams.get('reason') || 'distraction';
  const appName = searchParams.get('app') || 'browsing';

  const { rightNowHabits, setJustStartHabit, logHabit } = useGrounded();
  const bridge = getDesktopBridge();

  const avoidHabit = rightNowHabits.find((h) => h.kind === 'avoid');
  const suggestedHabit = avoidHabit || rightNowHabits[0] || null;

  const handleClose = async () => {
    if (bridge) {
      await bridge.closeCurrentPopup();
    } else {
      window.location.href = '/';
    }
  };

  const handleSnooze = async () => {
    if (bridge) {
      await bridge.snoozeNudges(25);
      await bridge.closeCurrentPopup();
    } else {
      window.location.href = '/';
    }
  };

  return (
    <div className="flex h-screen w-screen items-center justify-center bg-transparent p-2">
      <div className="glass-hud relative flex h-full w-full flex-col justify-between rounded-3xl border border-indigo-400/30 p-4">
        <button
          onClick={handleClose}
          className="absolute right-3 top-3 rounded-full p-1 text-slate-400 hover:bg-white/10 hover:text-white"
          aria-label="Close nudge"
        >
          <X className="h-4 w-4" />
        </button>

        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-indigo-500/20 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-300">
            <Sparkles className="h-3 w-3" />
            {reason === 'idle' ? 'Welcome back from break' : `Gentle Drift Check • ${appName}`}
          </div>
          <h1 className="mt-2 text-sm font-semibold text-white">
            {suggestedHabit
              ? `Want a 2-minute win on "${suggestedHabit.title}" first?`
              : 'Quick posture & water breath before you dive in.'}
          </h1>
          {suggestedHabit && (
            <p className="mt-1 text-xs text-slate-300">
              {suggestedHabit.replacementAction || suggestedHabit.tinyFirstStep}
            </p>
          )}
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          {suggestedHabit ? (
            <button
              onClick={() => {
                setJustStartHabit(suggestedHabit);
                if (suggestedHabit.kind === 'avoid') {
                  logHabit(suggestedHabit.id, 'standard', `Paused drift on ${appName}`);
                }
              }}
              className="tactile-btn flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-teal-500/90 px-3 py-2 text-xs font-semibold text-slate-950 hover:bg-teal-400"
            >
              <Zap className="h-3.5 w-3.5" />
              Do 2-Min Reset
            </button>
          ) : (
            <button
              onClick={handleClose}
              className="tactile-btn flex-1 rounded-xl bg-teal-500/90 px-3 py-2 text-xs font-semibold text-slate-950"
            >
              Got it
            </button>
          )}

          <button
            onClick={handleSnooze}
            className="tactile-btn inline-flex items-center gap-1 rounded-xl border border-white/15 bg-white/10 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-white/15"
          >
            <Clock className="h-3.5 w-3.5" />
            Snooze 25m
          </button>

          <button
            onClick={handleClose}
            className="tactile-btn rounded-xl px-2.5 py-2 text-xs text-slate-400 hover:text-white"
          >
            Keep browsing
          </button>
        </div>
      </div>
    </div>
  );
}

export default function NudgePage() {
  return (
    <Suspense fallback={<div className="h-screen w-screen bg-transparent" />}>
      <NudgeContent />
    </Suspense>
  );
}
