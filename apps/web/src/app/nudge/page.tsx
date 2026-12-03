'use client';

import React, { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Check, Clock, Gamepad2, Play, X } from 'lucide-react';
import { getDesktopBridge } from '@/lib/desktopBridge';
import { playSoundCue } from '@/lib/sound';
import { useGrounded } from '@/lib/store';

const BODY_RESET_CHECKS = [
  { id: 'water', label: 'Sip water' },
  { id: 'stretch', label: 'Drop shoulders / stretch' },
  { id: 'meds', label: 'Meds or bio break' },
];

function formatElapsed(minutes: number): string {
  if (minutes < 60) return `${minutes}m in`;
  const hrs = Math.floor(minutes / 60);
  const rem = minutes % 60;
  return rem === 0 ? `${hrs}h in` : `${hrs}h ${rem}m in`;
}

function NudgeContent() {
  const searchParams = useSearchParams();
  const reason = searchParams.get('reason') || 'distraction';
  const appName = searchParams.get('app') || 'browsing';
  const elapsedParam = Number(searchParams.get('elapsed') || '60');
  const elapsedMinutes = Number.isFinite(elapsedParam) ? Math.max(1, elapsedParam) : 60;

  const { state, rightNowHabits, setJustStartHabit, logHabit, toggleRelaxMode } =
    useGrounded();
  const [checkedIds, setCheckedIds] = useState<string[]>([]);
  const bridge = getDesktopBridge();

  useEffect(() => {
    if (reason === 'break') {
      playSoundCue(state.progress.activeSoundPack, 'minimum');
    }
  }, [reason, state.progress.activeSoundPack]);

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

  const handleEndBreak = async () => {
    toggleRelaxMode(false);
    if (bridge) {
      await bridge.closeCurrentPopup();
    } else {
      window.location.href = '/';
    }
  };

  const toggleCheck = (id: string) => {
    playSoundCue(state.progress.activeSoundPack, 'braindump');
    setCheckedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  if (reason === 'break') {
    const interval = state.progress.relaxIntervalMinutes || 60;
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-transparent p-2">
        <div
          className="surface-hud relative flex h-full w-full flex-col justify-between rounded-2xl p-4"
          style={{ borderLeft: '3px solid var(--blue)' }}
        >
          <button
            onClick={handleClose}
            className="absolute right-3 top-3 rounded-lg p-1"
            style={{ color: 'var(--text-muted)' }}
            aria-label="Close check-in"
          >
            <X className="h-4 w-4" />
          </button>

          <div>
            <div
              className="font-mono-num flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-widest"
              style={{ color: 'var(--blue)' }}
            >
              <Gamepad2 className="h-3.5 w-3.5" />
              Break Check-In · {formatElapsed(elapsedMinutes)}
            </div>
            <h1
              className="font-display mt-1.5 text-base font-medium"
              style={{ color: 'var(--text-main)' }}
            >
              Quick body reset before the next round
            </h1>

            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {BODY_RESET_CHECKS.map((item) => {
                const done = checkedIds.includes(item.id);
                return (
                  <button
                    key={item.id}
                    onClick={() => toggleCheck(item.id)}
                    className="tactile-btn inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-medium"
                    style={{
                      borderColor: done ? 'var(--sage)' : 'var(--border-subtle)',
                      backgroundColor: done ? 'var(--sage-soft)' : 'var(--surface-inset)',
                      color: done ? 'var(--sage)' : 'var(--text-main)',
                    }}
                  >
                    {done && <Check className="h-3 w-3" />}
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-3 flex items-center gap-2">
            <button
              onClick={handleClose}
              className="tactile-btn flex-1 rounded-xl px-3 py-2 text-xs font-semibold"
              style={{ backgroundColor: 'var(--blue)', color: 'var(--sage-ink)' }}
            >
              Keep playing (+{interval}m)
            </button>
            <button
              onClick={handleEndBreak}
              className="tactile-btn rounded-xl border px-3 py-2 text-xs font-medium"
              style={{
                borderColor: 'var(--border-strong)',
                backgroundColor: 'var(--surface-inset)',
                color: 'var(--text-main)',
              }}
            >
              End break
            </button>
          </div>
        </div>
      </div>
    );
  }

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
