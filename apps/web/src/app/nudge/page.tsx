'use client';

import React, { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { Clock, Play, X } from 'lucide-react';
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
      <div
        className="surface-hud relative flex h-full w-full flex-col justify-between rounded-2xl p-4"
        style={{ borderLeft: '3px solid var(--spark)' }}
      >
        <button
          onClick={handleClose}
          className="absolute right-3 top-3 rounded-lg p-1"
          style={{ color: 'var(--text-muted)' }}
          aria-label="Close nudge"
        >
          <X className="h-4 w-4" />
        </button>

        <div>
          <div
            className="font-mono-num text-[11px] font-medium uppercase tracking-widest"
            style={{ color: 'var(--blue)' }}
          >
            {reason === 'idle' ? 'Welcome back' : `Gentle Drift Check · ${appName}`}
          </div>
          <h1
            className="font-display mt-1.5 text-base font-medium"
            style={{ color: 'var(--text-main)' }}
          >
            {suggestedHabit
              ? `Try 2 minutes of "${suggestedHabit.title}" first?`
              : 'Quick posture check & sip of water before diving in.'}
          </h1>
          {suggestedHabit && (
            <p className="mt-1 text-xs" style={{ color: 'var(--text-muted)' }}>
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
              className="tactile-btn flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold"
              style={{ backgroundColor: 'var(--spark)', color: 'var(--spark-ink)' }}
            >
              <Play className="h-3.5 w-3.5" />
              Do 2-Min Reset
            </button>
          ) : (
            <button
              onClick={handleClose}
              className="tactile-btn flex-1 rounded-xl px-3 py-2 text-xs font-semibold"
              style={{ backgroundColor: 'var(--sage)', color: 'var(--sage-ink)' }}
            >
              Got it
            </button>
          )}

          <button
            onClick={handleSnooze}
            className="tactile-btn inline-flex items-center gap-1 rounded-xl border px-3 py-2 text-xs font-medium"
            style={{
              borderColor: 'var(--border-subtle)',
              backgroundColor: 'var(--surface-inset)',
              color: 'var(--text-main)',
            }}
          >
            <Clock className="h-3.5 w-3.5" />
            Snooze 25m
          </button>

          <button
            onClick={handleClose}
            className="tactile-btn rounded-xl px-2.5 py-2 text-xs"
            style={{ color: 'var(--text-muted)' }}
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
