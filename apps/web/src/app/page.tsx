'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  BatteryLow,
  ChevronDown,
  ChevronRight,
  Flame,
  Plus,
  Shield,
  Sparkles,
  Sun,
  Sunset,
  Briefcase,
} from 'lucide-react';
import { BrainDumpPanel } from '@/components/BrainDumpPanel';
import { HabitCard } from '@/components/HabitCard';
import { useGrounded } from '@/lib/store';

const BUCKET_META = {
  morning: { label: 'Morning Window', icon: Sun, hint: 'Start small — one tiny win sets the day' },
  work: { label: 'Work / Focus Window', icon: Briefcase, hint: 'Keep only what matters Right Now in sight' },
  evening: { label: 'Evening Wind-Down', icon: Sunset, hint: 'Gentle closure, zero streak guilt' },
};

export default function HomeCockpitPage() {
  const {
    state,
    storageMode,
    levelInfo,
    overallMomentum,
    totalGraceShields,
    rightNowHabits,
    laterTodayHabits,
    completedTodayHabits,
    currentBucket,
    toggleLowBatteryMode,
  } = useGrounded();

  const [showLater, setShowLater] = useState(false);
  const [showDone, setShowDone] = useState(true);

  const meta = BUCKET_META[currentBucket];
  const BucketIcon = meta.icon;

  return (
    <div className="space-y-6">
      {/* Momentum & Low-Battery Header */}
      <section className="glass-card rounded-3xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-medium text-indigo-300">
              <BucketIcon className="h-4 w-4" />
              <span>{meta.label}</span>
              <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] text-slate-300">
                {storageMode === 'supabase' ? 'Cloud Sync' : 'Local Mode'}
              </span>
            </div>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-white">
              Right Now
            </h1>
            <p className="text-xs text-slate-400">{meta.hint}</p>
          </div>

          <button
            onClick={toggleLowBatteryMode}
            className={`tactile-btn flex items-center gap-2 rounded-2xl border px-4 py-2.5 text-sm font-medium ${
              state.progress.lowBatteryMode
                ? 'border-amber-400/50 bg-amber-500/20 text-amber-200 shadow-lg shadow-amber-500/10'
                : 'border-white/15 bg-white/5 text-slate-200 hover:bg-white/10'
            }`}
          >
            <BatteryLow className="h-4 w-4" />
            {state.progress.lowBatteryMode ? 'Low-Battery Mode: ON' : 'Low-Battery Mode'}
          </button>
        </div>

        <div className="mt-5 grid grid-cols-3 gap-3">
          <div className="rounded-2xl border border-white/10 bg-black/25 p-3">
            <div className="flex items-center gap-1.5 text-xs text-slate-400">
              <Flame className="h-3.5 w-3.5 text-teal-300" />
              Momentum
            </div>
            <div className="mt-1 text-xl font-bold text-white">{overallMomentum}%</div>
            <div className="text-[11px] text-slate-400">14-day rolling</div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-black/25 p-3">
            <div className="flex items-center gap-1.5 text-xs text-slate-400">
              <Shield className="h-3.5 w-3.5 text-indigo-300" />
              Grace Shields
            </div>
            <div className="mt-1 text-xl font-bold text-white">{totalGraceShields}</div>
            <div className="text-[11px] text-slate-400">Misses buffered</div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-black/25 p-3">
            <div className="flex items-center gap-1.5 text-xs text-slate-400">
              <Sparkles className="h-3.5 w-3.5 text-amber-300" />
              Lvl {levelInfo.level}
            </div>
            <div className="mt-1 text-sm font-semibold text-white truncate">
              {levelInfo.title}
            </div>
            <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-gradient-to-r from-indigo-400 to-teal-300 transition-all duration-300"
                style={{ width: `${levelInfo.progressPct}%` }}
              />
            </div>
          </div>
        </div>
      </section>

      {/* Right Now Focus Stack */}
      <section className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-300">
            Focus Queue ({rightNowHabits.length})
          </h2>
          <Link
            href="/habits"
            className="inline-flex items-center gap-1 text-xs font-medium text-indigo-300 hover:text-indigo-200"
          >
            <Plus className="h-3.5 w-3.5" /> Manage Habits
          </Link>
        </div>

        {rightNowHabits.length === 0 ? (
          <div className="glass-card rounded-3xl p-7 text-center">
            <Sparkles className="mx-auto h-8 w-8 text-teal-300" />
            <h3 className="mt-3 text-base font-semibold text-white">
              Right Now is clear!
            </h3>
            <p className="mt-1 text-sm text-slate-400">
              You handled everything in this window. Go enjoy guilt-free time or park a thought below.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {rightNowHabits.map((habit) => (
              <HabitCard key={habit.id} habit={habit} />
            ))}
          </div>
        )}
      </section>

      {/* Quick Brain Dump */}
      <BrainDumpPanel />

      {/* Collapsed Later Today Peek */}
      {laterTodayHabits.length > 0 && (
        <section className="glass-card rounded-3xl p-4">
          <button
            onClick={() => setShowLater((s) => !s)}
            className="flex w-full items-center justify-between text-left text-sm font-medium text-slate-300"
          >
            <span>Later Today ({laterTodayHabits.length} hidden to prevent overwhelm)</span>
            {showLater ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
          </button>
          {showLater && (
            <div className="mt-3 space-y-3">
              {laterTodayHabits.map((habit) => (
                <HabitCard key={habit.id} habit={habit} />
              ))}
            </div>
          )}
        </section>
      )}

      {/* Completed Today */}
      {completedTodayHabits.length > 0 && (
        <section className="glass-card rounded-3xl p-4">
          <button
            onClick={() => setShowDone((s) => !s)}
            className="flex w-full items-center justify-between text-left text-sm font-medium text-teal-300"
          >
            <span>Wins Today ({completedTodayHabits.length})</span>
            {showDone ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
          </button>
          {showDone && (
            <div className="mt-3 space-y-3">
              {completedTodayHabits.map((habit) => (
                <HabitCard key={habit.id} habit={habit} completedToday />
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
