'use client';

import React, { useEffect, useState } from 'react';
import { Check, Pause, Play, RotateCcw, Sparkles, X } from 'lucide-react';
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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-md">
      <div className="glass-hud relative w-full max-w-md rounded-3xl p-6 text-center">
        <button
          onClick={() => setJustStartHabit(null)}
          className="tactile-btn absolute right-4 top-4 rounded-full p-2 text-slate-400 hover:bg-white/10 hover:text-white"
          aria-label="Close timer"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-indigo-500/20 px-3 py-1 text-xs font-medium text-indigo-300">
          <Sparkles className="h-3.5 w-3.5" />
          2-Minute Just Start Helper
        </div>

        <h2 className="mt-2 text-xl font-semibold text-white">{justStartHabit.title}</h2>
        <p className="mt-2 rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-slate-200">
          Tiny first step: <span className="font-medium text-teal-300">{justStartHabit.tinyFirstStep}</span>
        </p>

        <div className="relative mx-auto my-6 flex h-44 w-44 items-center justify-center">
          <div className="animate-breathe absolute inset-0 rounded-full border-2 border-indigo-400/40 bg-indigo-500/10" />
          <svg className="absolute inset-0 h-full w-full -rotate-90" viewBox="0 0 120 120">
            <circle
              cx="60"
              cy="60"
              r="52"
              fill="none"
              stroke="rgba(255,255,255,0.08)"
              strokeWidth="6"
            />
            <circle
              cx="60"
              cy="60"
              r="52"
              fill="none"
              stroke="var(--accent-2)"
              strokeWidth="6"
              strokeLinecap="round"
              strokeDasharray={326.7}
              strokeDashoffset={326.7 - (326.7 * pct) / 100}
            />
          </svg>
          <div className="relative z-10">
            <div className="font-mono text-4xl font-bold tracking-tight text-white">
              {mins}:{secs}
            </div>
            <div className="mt-1 text-xs text-slate-400">
              {secondsLeft === 0 ? 'You broke inertia!' : 'Only 2 minutes required'}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-center gap-3">
          <button
            onClick={() => setRunning((r) => !r)}
            className="tactile-btn flex items-center gap-2 rounded-xl border border-white/15 bg-white/10 px-4 py-2.5 text-sm font-medium text-white hover:bg-white/15"
          >
            {running ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
            {running ? 'Pause' : 'Resume'}
          </button>
          <button
            onClick={() => {
              setSecondsLeft(120);
              setRunning(true);
            }}
            className="tactile-btn rounded-xl border border-white/15 bg-white/5 p-2.5 text-slate-300 hover:bg-white/10"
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
          className="tactile-btn mt-5 flex w-full items-center justify-center gap-2 rounded-2xl bg-teal-500/90 px-4 py-3 text-sm font-semibold text-slate-950 shadow-lg shadow-teal-500/20 hover:bg-teal-400"
        >
          <Check className="h-4 w-4" />
          I started! Log Minimum Win
        </button>
      </div>
    </div>
  );
}
