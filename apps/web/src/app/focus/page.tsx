'use client';

import React, { useMemo, useState } from 'react';
import {
  Check,
  Coffee,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Shield,
  Sparkles,
  Trash2,
  Volume2,
  Youtube,
} from 'lucide-react';
import {
  AmbientSoundId,
  computeFocusXp,
  FOCUS_PRESETS,
  getLocalDateKey,
  getTodayFocusSummary,
} from '@grounded/shared';
import { BrainDumpPanel } from '@/components/BrainDumpPanel';
import { useDevicePlatform } from '@/lib/platform';
import { useGrounded } from '@/lib/store';

const AMBIENT_OPTIONS: { id: AmbientSoundId; label: string }[] = [
  { id: 'none', label: 'Off' },
  { id: 'brown-noise', label: 'Brown Noise' },
  { id: 'soft-rain', label: 'Soft Rain' },
  { id: 'warm-drone', label: 'Warm Drone' },
];

const BREAK_CUES = ['Drink water', '20-20-20 eyes off screen', 'Stretch shoulders'];

function formatMmSs(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export default function FocusTimerPage() {
  const {
    state,
    focusRemainingSeconds,
    startFocusTimer,
    pauseFocusTimer,
    resumeFocusTimer,
    resetFocusTimer,
    extendFocusTimer,
    startFocusBreak,
    completeFocusSprint,
    updateFocusDraft,
    addFocusSubStep,
    toggleFocusSubStep,
    removeFocusSubStep,
  } = useGrounded();

  const { platform, isElectron } = useDevicePlatform();
  const [subStepDraft, setSubStepDraft] = useState('');
  const [customMinutes, setCustomMinutes] = useState<string>('');
  const [breakCuesDone, setBreakCuesDone] = useState<string[]>([]);

  const timer = state.focusTimer;
  const todayKey = getLocalDateKey();
  const todaySummary = useMemo(
    () => getTodayFocusSummary(state.focusSessions || [], todayKey),
    [state.focusSessions, todayKey]
  );
  const todaySessions = useMemo(
    () => (state.focusSessions || []).filter((s) => s.dateKey === todayKey),
    [state.focusSessions, todayKey]
  );
  const activeHabits = useMemo(
    () => state.habits.filter((h) => !h.archived && h.kind === 'build'),
    [state.habits]
  );

  const plannedTotalSecs =
    timer.phase === 'break' || timer.phase === 'break_done'
      ? Math.max(60, timer.breakMinutes * 60)
      : Math.max(60, (timer.accumulatedFocusMinutes || timer.focusMinutes) * 60);

  const progressPct =
    timer.phase === 'idle'
      ? 0
      : Math.min(100, Math.max(0, ((plannedTotalSecs - focusRemainingSeconds) / plannedTotalSecs) * 100));

  const ringStroke = timer.phase === 'break' || timer.phase === 'break_done' ? 'var(--blue)' : 'var(--sage)';
  const showDesktopShield = isElectron || platform === 'desktop';

  const handleAddStep = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subStepDraft.trim()) return;
    addFocusSubStep(subStepDraft);
    setSubStepDraft('');
  };

  const handleApplyCustom = (e: React.FormEvent) => {
    e.preventDefault();
    const val = Number(customMinutes);
    if (!Number.isFinite(val) || val < 1 || val > 180) return;
    updateFocusDraft({ focusMinutes: Math.round(val) });
    setCustomMinutes('');
  };

  const toggleBreakCue = (cue: string) => {
    setBreakCuesDone((prev) =>
      prev.includes(cue) ? prev.filter((c) => c !== cue) : [...prev, cue]
    );
  };

  return (
    <div className="space-y-8">
      {/* Editorial Masthead */}
      <section
        className="flex flex-col justify-between gap-4 border-b pb-5 sm:flex-row sm:items-end"
        style={{ borderColor: 'var(--border-subtle)' }}
      >
        <div>
          <div
            className="font-mono-num text-[11px] uppercase tracking-widest"
            style={{ color: 'var(--blue)' }}
          >
            Study & Coursework
          </div>
          <h1
            className="font-display mt-1 text-3xl font-medium sm:text-4xl"
            style={{ color: 'var(--text-main)' }}
          >
            Focus Timer
          </h1>
          <p className="mt-1 text-sm" style={{ color: 'var(--text-muted)' }}>
            Flexible ADHD sprints with a gentle landing — never cut off good flow abruptly.
          </p>
        </div>

        <div className="flex items-baseline gap-6">
          <div>
            <div
              className="font-mono-num text-[11px] uppercase tracking-wider"
              style={{ color: 'var(--text-soft)' }}
            >
              Studied Today
            </div>
            <div
              className="font-mono-num mt-0.5 text-2xl font-semibold"
              style={{ color: 'var(--sage)' }}
            >
              {todaySummary.totalMinutes}m
            </div>
          </div>
          <div>
            <div
              className="font-mono-num text-[11px] uppercase tracking-wider"
              style={{ color: 'var(--text-soft)' }}
            >
              Sprints
            </div>
            <div
              className="font-mono-num mt-0.5 text-2xl font-semibold"
              style={{ color: 'var(--text-main)' }}
            >
              {todaySummary.sessionCount}
            </div>
          </div>
        </div>
      </section>

      {/* Asymmetric 2-Column Workspace */}
      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[1.5fr_1fr]">
        {/* Left: Timer + Intention + Micro-Steps */}
        <div className="space-y-6">
          {/* End-of-Sprint Transition Card */}
          {timer.phase === 'awaiting_break' && (
            <section
              className="surface-card rounded-2xl p-5 space-y-4"
              style={{ borderLeft: '3px solid var(--sage)', backgroundColor: 'var(--sage-soft)' }}
            >
              <div>
                <div
                  className="font-mono-num text-[11px] font-semibold uppercase tracking-widest"
                  style={{ color: 'var(--sage)' }}
                >
                  Sprint Complete · {timer.accumulatedFocusMinutes}m focused
                </div>
                <h2
                  className="font-display mt-1 text-2xl font-medium"
                  style={{ color: 'var(--text-main)' }}
                >
                  Still in the zone, or ready for a breather?
                </h2>
                <p className="mt-1 text-xs" style={{ color: 'var(--text-muted)' }}>
                  Finishing now awards +{computeFocusXp(timer.accumulatedFocusMinutes)} XP
                  {timer.linkedHabitId ? ' and logs your linked habit.' : '.'}
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => extendFocusTimer(10)}
                  className="tactile-btn inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-semibold"
                  style={{ backgroundColor: 'var(--spark)', color: 'var(--spark-ink)' }}
                >
                  <Plus className="h-3.5 w-3.5" />
                  +10m I&apos;m in the zone
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setBreakCuesDone([]);
                    startFocusBreak(timer.breakMinutes);
                  }}
                  className="tactile-btn inline-flex items-center gap-1.5 rounded-xl border px-4 py-2.5 text-xs font-semibold"
                  style={{
                    borderColor: 'var(--blue)',
                    backgroundColor: 'var(--blue-soft)',
                    color: 'var(--blue)',
                  }}
                >
                  <Coffee className="h-3.5 w-3.5" />
                  Take {timer.breakMinutes}m guided break
                </button>
                <button
                  type="button"
                  onClick={completeFocusSprint}
                  className="tactile-btn inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-semibold"
                  style={{ backgroundColor: 'var(--sage)', color: 'var(--sage-ink)' }}
                >
                  <Check className="h-3.5 w-3.5" />
                  Finish & log XP
                </button>
              </div>
            </section>
          )}

          {/* Guided Break Card */}
          {(timer.phase === 'break' || timer.phase === 'break_done') && (
            <section
              className="surface-card rounded-2xl p-5 space-y-4"
              style={{ borderLeft: '3px solid var(--blue)', backgroundColor: 'var(--blue-soft)' }}
            >
              <div>
                <div
                  className="font-mono-num text-[11px] font-semibold uppercase tracking-widest"
                  style={{ color: 'var(--blue)' }}
                >
                  {timer.phase === 'break_done' ? 'Break Complete' : 'Guided Study Break'}
                </div>
                <h2
                  className="font-display mt-1 text-xl font-medium"
                  style={{ color: 'var(--text-main)' }}
                >
                  {timer.phase === 'break_done'
                    ? 'Ready for the next round, or wrap up here?'
                    : 'Step back from the screen for a minute'}
                </h2>
              </div>

              <div className="flex flex-wrap gap-2">
                {BREAK_CUES.map((cue) => {
                  const done = breakCuesDone.includes(cue);
                  return (
                    <button
                      key={cue}
                      type="button"
                      onClick={() => toggleBreakCue(cue)}
                      className="tactile-btn inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium"
                      style={{
                        borderColor: done ? 'var(--sage)' : 'var(--border-strong)',
                        backgroundColor: done ? 'var(--sage-soft)' : 'var(--surface-1)',
                        color: done ? 'var(--sage)' : 'var(--text-main)',
                      }}
                    >
                      {done && <Check className="h-3 w-3" />}
                      {cue}
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => startFocusTimer()}
                  className="tactile-btn inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-semibold"
                  style={{ backgroundColor: 'var(--spark)', color: 'var(--spark-ink)' }}
                >
                  <Play className="h-3.5 w-3.5" />
                  Start next {timer.focusMinutes}m sprint
                </button>
                <button
                  type="button"
                  onClick={completeFocusSprint}
                  className="tactile-btn inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-semibold"
                  style={{ backgroundColor: 'var(--sage)', color: 'var(--sage-ink)' }}
                >
                  <Check className="h-3.5 w-3.5" />
                  Finish & log +{computeFocusXp(timer.accumulatedFocusMinutes)} XP
                </button>
              </div>
            </section>
          )}

          {/* Main Timer Card */}
          <section
            className="surface-card rounded-2xl p-6 space-y-6"
            style={{
              borderLeft: timer.phase === 'focus' && !timer.isPaused ? '3px solid var(--sage)' : undefined,
            }}
          >
            {/* Presets & Custom */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1.5">
                {FOCUS_PRESETS.map((preset) => {
                  const active =
                    timer.focusMinutes === preset.focusMinutes &&
                    timer.breakMinutes === preset.breakMinutes;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      disabled={timer.phase !== 'idle'}
                      onClick={() =>
                        updateFocusDraft({
                          focusMinutes: preset.focusMinutes,
                          breakMinutes: preset.breakMinutes,
                        })
                      }
                      title={preset.hint}
                      className="tactile-btn font-mono-num rounded-lg border px-3 py-1.5 text-xs font-medium disabled:opacity-50"
                      style={{
                        borderColor: active ? 'var(--sage)' : 'var(--border-subtle)',
                        backgroundColor: active ? 'var(--sage-soft)' : 'var(--surface-inset)',
                        color: active ? 'var(--sage)' : 'var(--text-main)',
                      }}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>

              {timer.phase === 'idle' && (
                <form onSubmit={handleApplyCustom} className="flex items-center gap-1.5">
                  <input
                    type="number"
                    min={1}
                    max={180}
                    value={customMinutes}
                    onChange={(e) => setCustomMinutes(e.target.value)}
                    placeholder="Custom min"
                    className="font-mono-num w-24 rounded-lg border px-2.5 py-1.5 text-xs outline-none"
                    style={{
                      borderColor: 'var(--border-subtle)',
                      backgroundColor: 'var(--surface-inset)',
                      color: 'var(--text-main)',
                    }}
                  />
                  <button
                    type="submit"
                    className="tactile-btn rounded-lg border px-2.5 py-1.5 text-xs font-medium"
                    style={{
                      borderColor: 'var(--border-subtle)',
                      backgroundColor: 'var(--surface-2)',
                      color: 'var(--text-muted)',
                    }}
                  >
                    Set
                  </button>
                </form>
              )}
            </div>

            {/* Circular Timer Ring */}
            <div className="flex flex-col items-center py-2">
              <div className="relative flex h-56 w-56 items-center justify-center">
                <svg className="absolute inset-0 h-full w-full -rotate-90" viewBox="0 0 140 140">
                  <circle
                    cx="70"
                    cy="70"
                    r="62"
                    fill="none"
                    stroke="var(--border-subtle)"
                    strokeWidth="5"
                  />
                  <circle
                    cx="70"
                    cy="70"
                    r="62"
                    fill="none"
                    stroke={ringStroke}
                    strokeWidth="5"
                    strokeLinecap="round"
                    strokeDasharray={389.56}
                    strokeDashoffset={389.56 - (389.56 * progressPct) / 100}
                    style={{ transition: 'stroke-dashoffset 350ms linear' }}
                  />
                </svg>
                <div className="text-center">
                  <div
                    className="font-mono-num text-[11px] uppercase tracking-widest"
                    style={{ color: 'var(--text-soft)' }}
                  >
                    {timer.phase === 'break'
                      ? 'Break'
                      : timer.phase === 'focus'
                        ? timer.isPaused
                          ? 'Paused'
                          : 'Focusing'
                        : timer.phase === 'awaiting_break'
                          ? 'Done'
                          : 'Ready'}
                  </div>
                  <div
                    className="font-mono-num mt-1 text-5xl font-semibold tracking-tight"
                    style={{ color: 'var(--text-main)' }}
                  >
                    {formatMmSs(focusRemainingSeconds)}
                  </div>
                  <div className="mt-1 text-xs" style={{ color: 'var(--text-muted)' }}>
                    {timer.breakMinutes}m break after
                  </div>
                </div>
              </div>

              {/* Primary Controls */}
              <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
                {timer.phase === 'idle' && (
                  <button
                    type="button"
                    onClick={() => startFocusTimer()}
                    className="tactile-btn inline-flex items-center gap-2 rounded-xl px-6 py-3 text-sm font-semibold"
                    style={{ backgroundColor: 'var(--spark)', color: 'var(--spark-ink)' }}
                  >
                    <Play className="h-4 w-4" />
                    Start {timer.focusMinutes}m Study Sprint
                  </button>
                )}

                {(timer.phase === 'focus' || timer.phase === 'break') && (
                  <>
                    {timer.isPaused ? (
                      <button
                        type="button"
                        onClick={resumeFocusTimer}
                        className="tactile-btn inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold"
                        style={{ backgroundColor: 'var(--spark)', color: 'var(--spark-ink)' }}
                      >
                        <Play className="h-4 w-4" />
                        Resume
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={pauseFocusTimer}
                        className="tactile-btn inline-flex items-center gap-2 rounded-xl border px-5 py-2.5 text-sm font-semibold"
                        style={{
                          borderColor: 'var(--border-strong)',
                          backgroundColor: 'var(--surface-2)',
                          color: 'var(--text-main)',
                        }}
                      >
                        <Pause className="h-4 w-4" />
                        Pause
                      </button>
                    )}

                    {timer.phase === 'focus' && (
                      <>
                        <button
                          type="button"
                          onClick={() => extendFocusTimer(10)}
                          className="tactile-btn inline-flex items-center gap-1 rounded-xl border px-3.5 py-2.5 text-xs font-medium"
                          style={{
                            borderColor: 'var(--border-subtle)',
                            backgroundColor: 'var(--surface-inset)',
                            color: 'var(--text-main)',
                          }}
                        >
                          <Plus className="h-3.5 w-3.5" />
                          10m
                        </button>
                        <button
                          type="button"
                          onClick={completeFocusSprint}
                          className="tactile-btn inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2.5 text-xs font-semibold"
                          style={{ backgroundColor: 'var(--sage-soft)', color: 'var(--sage)' }}
                        >
                          <Check className="h-3.5 w-3.5" />
                          Finish Early
                        </button>
                      </>
                    )}

                    <button
                      type="button"
                      onClick={resetFocusTimer}
                      className="tactile-btn rounded-xl border p-2.5"
                      style={{
                        borderColor: 'var(--border-subtle)',
                        backgroundColor: 'var(--surface-inset)',
                        color: 'var(--text-muted)',
                      }}
                      title="Reset timer"
                    >
                      <RotateCcw className="h-4 w-4" />
                    </button>
                  </>
                )}
              </div>
            </div>

            {/* Single Study Intention + Micro-Steps */}
            <div
              className="space-y-4 border-t pt-5"
              style={{ borderColor: 'var(--border-subtle)' }}
            >
              <div>
                <label
                  className="font-mono-num block text-[11px] uppercase tracking-widest"
                  style={{ color: 'var(--text-soft)' }}
                >
                  Single Study Intention
                </label>
                <input
                  type="text"
                  value={timer.intention}
                  onChange={(e) => updateFocusDraft({ intention: e.target.value })}
                  placeholder="What is the ONE assignment or topic right now?"
                  className="mt-1.5 w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none"
                  style={{
                    borderColor: 'var(--border-subtle)',
                    backgroundColor: 'var(--surface-inset)',
                    color: 'var(--text-main)',
                  }}
                />
              </div>

              <div>
                <div className="flex items-baseline justify-between">
                  <span
                    className="font-mono-num text-[11px] uppercase tracking-widest"
                    style={{ color: 'var(--text-soft)' }}
                  >
                    Tiny Micro-Steps
                  </span>
                  <span className="text-[11px]" style={{ color: 'var(--text-soft)' }}>
                    Break overwhelm into 2–3 pieces
                  </span>
                </div>

                {timer.subSteps.length > 0 && (
                  <ul className="mt-2 divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
                    {timer.subSteps.map((step) => (
                      <li
                        key={step.id}
                        className="flex items-center justify-between gap-2 py-2 text-sm"
                        style={{ borderColor: 'var(--border-subtle)' }}
                      >
                        <button
                          type="button"
                          onClick={() => toggleFocusSubStep(step.id)}
                          className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                        >
                          <span
                            className="flex h-4 w-4 shrink-0 items-center justify-center rounded border"
                            style={{
                              borderColor: step.done ? 'var(--sage)' : 'var(--border-strong)',
                              backgroundColor: step.done ? 'var(--sage)' : 'transparent',
                              color: 'var(--sage-ink)',
                            }}
                          >
                            {step.done && <Check className="h-3 w-3" />}
                          </span>
                          <span
                            className={`truncate ${step.done ? 'line-through' : ''}`}
                            style={{ color: step.done ? 'var(--text-soft)' : 'var(--text-main)' }}
                          >
                            {step.text}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => removeFocusSubStep(step.id)}
                          className="rounded-md p-1 opacity-60 hover:opacity-100"
                          style={{ color: 'var(--text-muted)' }}
                          aria-label="Remove micro-step"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}

                <form onSubmit={handleAddStep} className="mt-2.5 flex gap-2">
                  <input
                    type="text"
                    value={subStepDraft}
                    onChange={(e) => setSubStepDraft(e.target.value)}
                    placeholder="e.g., Open PDF & outline Q1–Q3..."
                    className="w-full rounded-xl border px-3 py-2 text-xs outline-none"
                    style={{
                      borderColor: 'var(--border-subtle)',
                      backgroundColor: 'var(--surface-inset)',
                      color: 'var(--text-main)',
                    }}
                  />
                  <button
                    type="submit"
                    className="tactile-btn inline-flex shrink-0 items-center gap-1 rounded-xl border px-3 py-2 text-xs font-medium"
                    style={{
                      borderColor: 'var(--border-strong)',
                      backgroundColor: 'var(--surface-2)',
                      color: 'var(--text-main)',
                    }}
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add
                  </button>
                </form>
              </div>
            </div>
          </section>
        </div>

        {/* Right Companion Rail */}
        <aside className="space-y-5 lg:sticky lg:top-20">
          {/* Ambient Focus Soundscapes */}
          <section className="surface-card rounded-2xl p-5 space-y-3.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Volume2 className="h-4 w-4" style={{ color: 'var(--blue)' }} />
                <h2
                  className="font-display text-lg font-medium"
                  style={{ color: 'var(--text-main)' }}
                >
                  Ambient Soundscape
                </h2>
              </div>
              <span className="text-[11px]" style={{ color: 'var(--text-soft)' }}>
                Plays while focusing
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {AMBIENT_OPTIONS.map((opt) => {
                const active = timer.ambientSound === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => updateFocusDraft({ ambientSound: opt.id })}
                    className="tactile-btn rounded-xl border px-3 py-2 text-xs font-medium"
                    style={{
                      borderColor: active ? 'var(--blue)' : 'var(--border-subtle)',
                      backgroundColor: active ? 'var(--blue-soft)' : 'var(--surface-inset)',
                      color: active ? 'var(--blue)' : 'var(--text-main)',
                    }}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            {timer.ambientSound !== 'none' && (
              <div className="flex items-center gap-3 pt-1">
                <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  Volume
                </span>
                <input
                  type="range"
                  min={0.05}
                  max={1}
                  step={0.05}
                  value={timer.ambientVolume ?? 0.35}
                  onChange={(e) => updateFocusDraft({ ambientVolume: Number(e.target.value) })}
                  className="w-full accent-[var(--sage)]"
                />
              </div>
            )}
          </section>

          {/* Linked Habit + Study Drift Shield */}
          <section className="surface-card rounded-2xl p-5 space-y-4">
            <div>
              <label
                className="font-mono-num flex items-center gap-1.5 text-[11px] uppercase tracking-widest"
                style={{ color: 'var(--text-soft)' }}
              >
                <Sparkles className="h-3.5 w-3.5" style={{ color: 'var(--sage)' }} />
                Auto-Complete Habit on Finish
              </label>
              <select
                value={timer.linkedHabitId || ''}
                onChange={(e) =>
                  updateFocusDraft({ linkedHabitId: e.target.value ? e.target.value : null })
                }
                className="mt-2 w-full rounded-xl border px-3 py-2 text-xs outline-none"
                style={{
                  borderColor: 'var(--border-subtle)',
                  backgroundColor: 'var(--surface-2)',
                  color: 'var(--text-main)',
                }}
              >
                <option value="">None (just log Focus XP)</option>
                {activeHabits.map((h) => (
                  <option key={h.id} value={h.id}>
                    {h.title}
                  </option>
                ))}
              </select>
            </div>

            {showDesktopShield && (
              <div
                className="space-y-2.5 border-t pt-3.5"
                style={{ borderColor: 'var(--border-subtle)' }}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-xs font-medium" style={{ color: 'var(--text-main)' }}>
                    <Shield className="h-4 w-4" style={{ color: 'var(--sage)' }} />
                    Study Drift Shield (3m cooldown)
                  </div>
                  <span
                    className="font-mono-num text-[11px]"
                    style={{
                      color:
                        timer.phase === 'focus' && !timer.isPaused
                          ? 'var(--sage)'
                          : 'var(--text-soft)',
                    }}
                  >
                    {timer.phase === 'focus' && !timer.isPaused ? 'ARMED' : 'STANDBY'}
                  </span>
                </div>

                <div
                  className="flex items-center justify-between gap-2 rounded-xl border p-2.5"
                  style={{
                    borderColor: 'var(--border-subtle)',
                    backgroundColor: 'var(--surface-inset)',
                  }}
                >
                  <div className="flex items-center gap-2 text-xs" style={{ color: 'var(--text-muted)' }}>
                    <Youtube className="h-4 w-4 shrink-0" />
                    Allow YouTube for lectures
                  </div>
                  <button
                    type="button"
                    onClick={() => updateFocusDraft({ allowYoutube: !timer.allowYoutube })}
                    className="tactile-btn rounded-lg border px-2.5 py-1 text-[11px] font-semibold"
                    style={{
                      borderColor: timer.allowYoutube ? 'var(--sage)' : 'var(--border-strong)',
                      backgroundColor: timer.allowYoutube ? 'var(--sage-soft)' : 'var(--surface-2)',
                      color: timer.allowYoutube ? 'var(--sage)' : 'var(--text-muted)',
                    }}
                  >
                    {timer.allowYoutube ? 'ALLOWED' : 'BLOCKED'}
                  </button>
                </div>
              </div>
            )}
          </section>

          {/* Mid-Session Brain Dump */}
          <BrainDumpPanel compact />

          {/* Today's Completed Study Sprints */}
          {todaySessions.length > 0 && (
            <section className="surface-card rounded-2xl p-5 space-y-2.5">
              <div
                className="font-mono-num text-[11px] uppercase tracking-widest"
                style={{ color: 'var(--text-soft)' }}
              >
                Today&apos;s Study Log
              </div>
              <ul className="divide-y text-xs" style={{ borderColor: 'var(--border-subtle)' }}>
                {todaySessions.slice(0, 6).map((s) => (
                  <li
                    key={s.id}
                    className="flex items-center justify-between gap-2 py-2"
                    style={{ borderColor: 'var(--border-subtle)' }}
                  >
                    <span className="truncate font-medium" style={{ color: 'var(--text-main)' }}>
                      {s.intention}
                    </span>
                    <span
                      className="font-mono-num shrink-0"
                      style={{ color: 'var(--sage)' }}
                    >
                      {s.durationMinutes}m · +{s.xpEarned} XP
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}
