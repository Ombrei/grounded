'use client';

import React, { useEffect, useState } from 'react';
import { Check, Pause, Play, RotateCcw, X } from 'lucide-react';
import { playSoundCue } from '@/lib/sound';
import { useGrounded } from '@/lib/store';

export function JustStartModal() {
  const { justStartHabit, setJustStartHabit, logHabit, state } = useGrounded();
  const [secondsLeft, setSecondsLeft] = useState(120);
  const [running, setRunning] = useState(true);

  useEffect(() => {
    if (!justStartHabit) return;
    setSecondsLeft(120);
    setRunning(true);
  }, [justStartHabit]);

  useEffect(() => {
    if (!justStartHabit || !running) return;
    if (secondsLeft <= 0) {
      playSoundCue(state.progress.activeSoundPack, 'timer');
      setRunning(false);
      return;
    }
    const timer = setInterval(() => {
      setSecondsLeft((s) => Math.max(0, s - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [justStartHabit, running, secondsLeft, state.progress.activeSoundPack]);

  if (!justStartHabit) return null;

  const mins = Math.floor(secondsLeft / 60);
  const secs = String(secondsLeft % 60).padStart(2, '0');
  const elapsed = 120 - secondsLeft;
  const pct = Math.round((elapsed / 120) * 100);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm">
      <div className="surface-hud relative w-full max-w-md rounded-2xl p-6 text-center">
        <button
          onClick={() => setJustStartHabit(null)}
          className="tactile-btn absolute right-4 top-4 rounded-lg p-1.5"
          style={{ color: 'var(--text-muted)' }}
          aria-label="Close timer"
        >
          <X className="h-4 w-4" />
        </button>

        <div
          className="font-mono-num text-[11px] font-medium uppercase tracking-widest"
          style={{ color: 'var(--blue)' }}
        >
          2-Minute Just Start
        </div>

        <h2
          className="font-display mt-2 text-2xl font-medium"
          style={{ color: 'var(--text-main)' }}
        >
          {justStartHabit.title}
        </h2>

        <p
          className="mt-3 rounded-xl border px-4 py-2.5 text-sm"
          style={{
            borderColor: 'var(--border-subtle)',
            backgroundColor: 'var(--surface-inset)',
            color: 'var(--text-muted)',
          }}
        >
          First step:{' '}
          <span className="font-medium" style={{ color: 'var(--text-main)' }}>
            {justStartHabit.tinyFirstStep}
          </span>
        </p>

        <div className="relative mx-auto my-6 flex h-44 w-44 items-center justify-center">
          <div
            className="animate-breathe absolute inset-2 rounded-full border"
            style={{
              borderColor: 'var(--sage)',
              backgroundColor: 'var(--sage-soft)',
            }}
          />
          <svg className="absolute inset-0 h-full w-full -rotate-90" viewBox="0 0 120 120">
            <circle
              cx="60"
              cy="60"
              r="52"
              fill="none"
              stroke="var(--border-subtle)"
              strokeWidth="4"
            />
            <circle
              cx="60"
              cy="60"
              r="52"
              fill="none"
              stroke="var(--sage)"
              strokeWidth="4"
              strokeLinecap="round"
              strokeDasharray={326.7}
              strokeDashoffset={326.7 - (326.7 * pct) / 100}
            />
          </svg>
          <div className="relative z-10">
            <div
              className="font-mono-num text-4xl font-semibold"
              style={{ color: 'var(--text-main)' }}
            >
              {mins}:{secs}
            </div>
            <div className="mt-1 text-xs" style={{ color: 'var(--text-muted)' }}>
              {secondsLeft === 0 ? 'Inertia broken.' : 'Just two minutes'}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-center gap-2.5">
          <button
            onClick={() => setRunning((r) => !r)}
            className="tactile-btn flex items-center gap-2 rounded-xl border px-4 py-2 text-sm font-medium"
            style={{
              borderColor: 'var(--border-strong)',
              backgroundColor: 'var(--surface-2)',
              color: 'var(--text-main)',
            }}
          >
            {running ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
            {running ? 'Pause' : 'Resume'}
          </button>
          <button
            onClick={() => {
              setSecondsLeft(120);
              setRunning(true);
            }}
            className="tactile-btn rounded-xl border p-2"
            style={{
              borderColor: 'var(--border-subtle)',
              backgroundColor: 'var(--surface-inset)',
              color: 'var(--text-muted)',
            }}
            aria-label="Reset timer"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
        </div>

        <button
          onClick={() => {
            logHabit(justStartHabit.id, 'minimum', 'Completed via 2-min Just Start');
            setJustStartHabit(null);
          }}
          className="tactile-btn mt-5 flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold"
          style={{
            backgroundColor: 'var(--spark)',
            color: 'var(--spark-ink)',
          }}
        >
          <Check className="h-4 w-4" />
          I started — Log Minimum Win
        </button>
      </div>
    </div>
  );
}
