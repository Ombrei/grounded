'use client';

import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { Habit, HabitKind, ScheduleType, TimeBucket } from '@grounded/shared';

interface HabitFormModalProps {
  open: boolean;
  initialHabit?: Habit | null;
  onClose: () => void;
  onSave: (habit: Omit<Habit, 'id' | 'createdAt' | 'sortOrder'> & { id?: string }) => void;
}

const WEEKDAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function HabitFormModal({
  open,
  initialHabit,
  onClose,
  onSave,
}: HabitFormModalProps) {
  const [title, setTitle] = useState('');
  const [kind, setKind] = useState<HabitKind>('build');
  const [timeBucket, setTimeBucket] = useState<TimeBucket>('morning');
  const [scheduleType, setScheduleType] = useState<ScheduleType>('daily');
  const [weekdays, setWeekdays] = useState<number[]>([1, 2, 3, 4, 5]);
  const [weeklyTarget, setWeeklyTarget] = useState(3);
  const [intervalDays, setIntervalDays] = useState(2);
  const [minimumLabel, setMinimumLabel] = useState('');
  const [standardLabel, setStandardLabel] = useState('');
  const [bonusLabel, setBonusLabel] = useState('');
  const [tinyFirstStep, setTinyFirstStep] = useState('');
  const [replacementAction, setReplacementAction] = useState('');

  useEffect(() => {
    if (!open) return;
    if (initialHabit) {
      setTitle(initialHabit.title);
      setKind(initialHabit.kind);
      setTimeBucket(initialHabit.timeBucket);
      setScheduleType(initialHabit.scheduleType);
      setWeekdays(initialHabit.weekdays);
      setWeeklyTarget(initialHabit.weeklyTarget);
      setIntervalDays(initialHabit.intervalDays);
      setMinimumLabel(initialHabit.minimumLabel);
      setStandardLabel(initialHabit.standardLabel);
      setBonusLabel(initialHabit.bonusLabel || '');
      setTinyFirstStep(initialHabit.tinyFirstStep);
      setReplacementAction(initialHabit.replacementAction || '');
    } else {
      setTitle('');
      setKind('build');
      setTimeBucket('morning');
      setScheduleType('daily');
      setWeekdays([1, 2, 3, 4, 5]);
      setWeeklyTarget(3);
      setIntervalDays(2);
      setMinimumLabel('');
      setStandardLabel('');
      setBonusLabel('');
      setTinyFirstStep('');
      setReplacementAction('');
    }
  }, [open, initialHabit]);

  if (!open) return null;

  const toggleDay = (d: number) => {
    setWeekdays((prev) =>
      prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d].sort()
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onSave({
      id: initialHabit?.id,
      title: title.trim(),
      kind,
      timeBucket,
      scheduleType,
      weekdays: weekdays.length > 0 ? weekdays : [0, 1, 2, 3, 4, 5, 6],
      weeklyTarget: Math.max(1, weeklyTarget),
      intervalDays: Math.max(1, intervalDays),
      minimumLabel: minimumLabel.trim() || '1 minute tiny version',
      standardLabel: standardLabel.trim() || 'Standard daily version',
      bonusLabel: bonusLabel.trim() || undefined,
      tinyFirstStep: tinyFirstStep.trim() || 'Open the app/tools and start for 30 seconds.',
      replacementAction: kind === 'avoid' ? replacementAction.trim() || undefined : undefined,
      archived: initialHabit?.archived ?? false,
    });
    onClose();
  };

  const inputStyle: React.CSSProperties = {
    borderColor: 'var(--border-subtle)',
    backgroundColor: 'var(--surface-inset)',
    color: 'var(--text-main)',
  };

  const selectStyle: React.CSSProperties = {
    borderColor: 'var(--border-subtle)',
    backgroundColor: 'var(--surface-2)',
    color: 'var(--text-main)',
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/65 p-4 backdrop-blur-sm">
      <form
        onSubmit={handleSubmit}
        className="surface-hud relative my-auto w-full max-w-lg rounded-2xl p-6"
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 rounded-lg p-1.5"
          style={{ color: 'var(--text-muted)' }}
          aria-label="Close modal"
        >
          <X className="h-4 w-4" />
        </button>

        <h2
          className="font-display text-xl font-medium"
          style={{ color: 'var(--text-main)' }}
        >
          {initialHabit ? 'Edit Habit' : 'New Habit Blueprint'}
        </h2>

        <div className="mt-4 space-y-3.5 text-sm">
          <div>
            <label className="mb-1 block text-xs" style={{ color: 'var(--text-muted)' }}>
              Habit Title
            </label>
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Take meds + drink water"
              className="w-full rounded-xl border px-3 py-2 outline-none"
              style={inputStyle}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs" style={{ color: 'var(--text-muted)' }}>
                Type
              </label>
              <select
                value={kind}
                onChange={(e) => setKind(e.target.value as HabitKind)}
                className="w-full rounded-xl border px-3 py-2 outline-none"
                style={selectStyle}
              >
                <option value="build">Build Habit</option>
                <option value="avoid">Avoid & Replace</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs" style={{ color: 'var(--text-muted)' }}>
                Right Now Bucket
              </label>
              <select
                value={timeBucket}
                onChange={(e) => setTimeBucket(e.target.value as TimeBucket)}
                className="w-full rounded-xl border px-3 py-2 outline-none"
                style={selectStyle}
              >
                <option value="morning">Morning (5am–12pm)</option>
                <option value="work">Work / Focus (12pm–6pm)</option>
                <option value="evening">Evening (6pm+)</option>
                <option value="anytime">Anytime</option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs" style={{ color: 'var(--text-muted)' }}>
              Flexible Schedule
            </label>
            <select
              value={scheduleType}
              onChange={(e) => setScheduleType(e.target.value as ScheduleType)}
              className="w-full rounded-xl border px-3 py-2 outline-none"
              style={selectStyle}
            >
              <option value="daily">Daily</option>
              <option value="weekdays">Specific Weekdays</option>
              <option value="weekly_quota">Flexible X Times / Week</option>
              <option value="interval">Every N Days</option>
            </select>
          </div>

          {scheduleType === 'weekdays' && (
            <div className="flex flex-wrap gap-1.5">
              {WEEKDAY_LABELS.map((lbl, idx) => (
                <button
                  type="button"
                  key={lbl}
                  onClick={() => toggleDay(idx)}
                  className="rounded-lg px-2.5 py-1 text-xs font-medium"
                  style={{
                    backgroundColor: weekdays.includes(idx)
                      ? 'var(--sage)'
                      : 'var(--surface-inset)',
                    color: weekdays.includes(idx) ? 'var(--sage-ink)' : 'var(--text-muted)',
                  }}
                >
                  {lbl}
                </button>
              ))}
            </div>
          )}

          {scheduleType === 'weekly_quota' && (
            <div>
              <label className="mb-1 block text-xs" style={{ color: 'var(--text-muted)' }}>
                Target Times Per Week
              </label>
              <input
                type="number"
                min={1}
                max={7}
                value={weeklyTarget}
                onChange={(e) => setWeeklyTarget(Number(e.target.value))}
                className="w-28 rounded-xl border px-3 py-2"
                style={inputStyle}
              />
            </div>
          )}

          {scheduleType === 'interval' && (
            <div>
              <label className="mb-1 block text-xs" style={{ color: 'var(--text-muted)' }}>
                Repeat Every N Days
              </label>
              <input
                type="number"
                min={1}
                max={30}
                value={intervalDays}
                onChange={(e) => setIntervalDays(Number(e.target.value))}
                className="w-28 rounded-xl border px-3 py-2"
                style={inputStyle}
              />
            </div>
          )}

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs" style={{ color: 'var(--sage)' }}>
                Minimum (Low-Battery)
              </label>
              <input
                required
                value={minimumLabel}
                onChange={(e) => setMinimumLabel(e.target.value)}
                placeholder="e.g., 1 min stretch"
                className="w-full rounded-xl border px-3 py-2"
                style={inputStyle}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs" style={{ color: 'var(--blue)' }}>
                Standard
              </label>
              <input
                required
                value={standardLabel}
                onChange={(e) => setStandardLabel(e.target.value)}
                placeholder="e.g., 15 min walk"
                className="w-full rounded-xl border px-3 py-2"
                style={inputStyle}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs" style={{ color: 'var(--sand)' }}>
                Bonus (Optional)
              </label>
              <input
                value={bonusLabel}
                onChange={(e) => setBonusLabel(e.target.value)}
                placeholder="e.g., 30 min workout"
                className="w-full rounded-xl border px-3 py-2"
                style={inputStyle}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs" style={{ color: 'var(--spark)' }}>
                2-Min Tiny First Step
              </label>
              <input
                required
                value={tinyFirstStep}
                onChange={(e) => setTinyFirstStep(e.target.value)}
                placeholder="e.g., Put shoes by the door"
                className="w-full rounded-xl border px-3 py-2"
                style={inputStyle}
              />
            </div>
          </div>

          {kind === 'avoid' && (
            <div>
              <label className="mb-1 block text-xs" style={{ color: 'var(--sand)' }}>
                Healthy Replacement Action
              </label>
              <input
                value={replacementAction}
                onChange={(e) => setReplacementAction(e.target.value)}
                placeholder="e.g., Drink water & park thought in Brain Dump"
                className="w-full rounded-xl border px-3 py-2"
                style={inputStyle}
              />
            </div>
          )}
        </div>

        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl px-4 py-2 text-sm"
            style={{ color: 'var(--text-muted)' }}
          >
            Cancel
          </button>
          <button
            type="submit"
            className="tactile-btn rounded-xl px-5 py-2 text-sm font-semibold"
            style={{ backgroundColor: 'var(--sage)', color: 'var(--sage-ink)' }}
          >
            Save Habit
          </button>
        </div>
      </form>
    </div>
  );
}
